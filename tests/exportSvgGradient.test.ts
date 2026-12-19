import { describe, expect, it } from 'vitest'
import { buildSvg, type SvgOptions, type SvgRow } from '../src/lib/exportSvg'
import { FALLBACK_COLOR, gradientId, safeIdPrefix } from '../src/lib/svgCommon'

const COLORS = ['#111111', '#222222', '#333333', '#444444', '#555555']
const ROWS: SvgRow[] = [
  { label: 'A', value: 10 },
  { label: 'B', value: 20 },
  { label: 'C', value: 30 },
]
type Kind = 'bar' | 'hbar'
const KINDS: Kind[] = ['bar', 'hbar']

function make(
  kind: Kind,
  rows: SvgRow[] = ROWS,
  o: Partial<SvgOptions> = {},
  title = 'T',
  unit = 'u',
): string {
  return buildSvg(title, unit, rows, {
    colors: COLORS.slice(0, 3),
    style: 'gradient',
    chartType: kind,
    ...o,
  })
}

const barRects = (svg: string) => svg.match(/<rect class="bar"[^>]*>/g) ?? []
const allIds = (svg: string) => [...svg.matchAll(/ id="([^"]*)"/g)].map(m => m[1])
const GRAD_RE =
  /<linearGradient id="([^"]+)" x1="0" y1="0" x2="(\d)" y2="(\d)"><stop offset="0" stop-color="([^"]*)"\/><stop offset="1" stop-color="([^"]*)"\/><\/linearGradient>/g
const gradients = (svg: string) =>
  [...svg.matchAll(GRAD_RE)].map(m => ({ id: m[1], x2: m[2], y2: m[3], from: m[4], to: m[5] }))

// 簡單的標籤配對檢查（不新增依賴）：使用者文字都已跳脫，不會出現多餘的 < 或 >。
function wellFormed(svg: string): boolean {
  const stack: string[] = []
  for (const m of svg.matchAll(/<(\/?)([A-Za-z][\w:-]*)[^>]*?(\/?)>/g)) {
    if (m[3] === '/') continue
    if (m[1] === '/') {
      if (stack.pop() !== m[2]) return false
    } else {
      stack.push(m[2])
    }
  }
  return stack.length === 0
}

describe.each(KINDS)('%s 漸層匯出', kind => {
  it('每列一個漸層，rect 指向對應 id，方向正確，defs 在 title 之後、背景之前', () => {
    const svg = make(kind)
    expect(svg.match(/<linearGradient/g)).toHaveLength(3)
    expect(svg.match(/<stop /g)).toHaveLength(6)
    const gs = gradients(svg)
    const rects = barRects(svg)
    expect(gs).toHaveLength(3)
    expect(rects).toHaveLength(3)
    rects.forEach((r, i) => expect(r).toContain(`fill="url(#${gs[i].id})"`))
    gs.forEach(g => {
      expect(g.x2).toBe(kind === 'bar' ? '0' : '1')
      expect(g.y2).toBe(kind === 'bar' ? '1' : '0')
    })
    expect(svg.indexOf('<defs>')).toBeGreaterThan(svg.indexOf('</title>'))
    expect(svg.indexOf('</defs>')).toBeLessThan(svg.indexOf('<rect x="0"'))
    expect(wellFormed(svg)).toBe(true)
  })

  it('色彩對應 colors[k] 到 colors[(k+2)%len]，列數大於色數時循環', () => {
    const rows: SvgRow[] = Array.from({ length: 7 }, (_, i) => ({ label: `r${i}`, value: i + 1 }))
    const gs = gradients(make(kind, rows, { colors: COLORS }))
    expect(gs).toHaveLength(7)
    gs.forEach((g, i) => {
      expect(g.from).toBe(COLORS[i % 5])
      expect(g.to).toBe(COLORS[((i % 5) + 2) % 5])
    })
  })

  it('1 色時兩端同色；colors 為空時用 FALLBACK_COLOR；顏色經跳脫', () => {
    gradients(make(kind, ROWS, { colors: ['#abcdef'] })).forEach(g => {
      expect(g.from).toBe('#abcdef')
      expect(g.to).toBe('#abcdef')
    })
    gradients(make(kind, ROWS, { colors: [] })).forEach(g => {
      expect(g.from).toBe(FALLBACK_COLOR)
      expect(g.to).toBe(FALLBACK_COLOR)
    })
    const svg = make(kind, ROWS, { colors: ['a"b'] })
    expect(svg).toContain('a&quot;b')
    expect(svg).not.toContain('a"b')
  })

  it('id 不重複，預設前綴為 svg-grad-N，不同前綴的 id 集合不相交', () => {
    const svg = make(kind)
    const ids = allIds(svg)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(['svg-grad-0', 'svg-grad-1', 'svg-grad-2'])
    const a = new Set(allIds(make(kind, ROWS, { idPrefix: 'a' })))
    const b = allIds(make(kind, ROWS, { idPrefix: 'b' }))
    expect(b.some(id => a.has(id))).toBe(false)
  })

  it('idPrefix 含特殊字元時被淨化，空字串退回預設值', () => {
    const evil = 'x" onload="y'
    const svg = make(kind, ROWS, { idPrefix: evil })
    expect(svg).not.toContain(evil)
    expect(svg).not.toContain('onload="y')
    allIds(svg).forEach(id => expect(id).toMatch(/^[A-Za-z0-9_-]+$/))
    expect(wellFormed(svg)).toBe(true)
    expect(allIds(make(kind, ROWS, { idPrefix: '' }))[0]).toBe('svg-grad-0')
  })

  it('標題、標籤與單位含特殊字元時已跳脫且結構合法', () => {
    const t = '<b>&"\''
    const svg = make(kind, [{ label: t, value: 5 }], {}, t, t)
    expect(svg).not.toContain('<b>')
    expect(svg).toContain('&lt;')
    expect(svg).toContain('&amp;')
    expect(svg).toContain('&quot;')
    expect(svg).toContain('&apos;')
    expect(wellFormed(svg)).toBe(true)
  })

  it('橫條圖含 bar、label、value 三種 class', () => {
    if (kind !== 'hbar') return
    const svg = make(kind)
    expect(svg).toContain('class="bar"')
    expect(svg).toContain('class="label"')
    expect(svg).toContain('class="value"')
  })

  it('空資料沒有 defs 與 bar', () => {
    const svg = make(kind, [])
    expect(svg).not.toContain('<defs')
    expect(svg).not.toContain('class="bar"')
    expect(wellFormed(svg)).toBe(true)
  })

  it('NaN、Infinity 與負值不會出現在輸出', () => {
    const rows: SvgRow[] = [
      { label: 'a', value: Number.NaN },
      { label: 'b', value: Number.POSITIVE_INFINITY },
      { label: 'c', value: -5 },
      { label: 'd', value: 3 },
    ]
    const svg = make(kind, rows)
    expect(svg).not.toMatch(/NaN|Infinity/)
    expect(barRects(svg)).toHaveLength(4)
  })

  it('flat 沒有 defs；除 defs 與 fill 外，gradient 輸出與 flat 逐字相同', () => {
    const flat = make(kind, ROWS, { style: 'flat' })
    expect(flat).not.toContain('<defs')
    expect(flat).not.toContain('url(#')
    let n = 0
    const stripped = make(kind)
      .replace(/<defs>[\s\S]*?<\/defs>\n/, '')
      .replace(/fill="url\(#[^)]+\)"/g, () => `fill="${COLORS[n++ % 3]}"`)
    expect(stripped).toBe(flat)
  })

  it('outline 沒有 defs，rect 為 fill="none" 加 stroke', () => {
    const svg = make(kind, ROWS, { style: 'outline' })
    expect(svg).not.toContain('<defs')
    expect(svg).not.toContain('url(#')
    barRects(svg).forEach((r, i) => {
      expect(r).toContain(`fill="none" stroke="${COLORS[i]}" stroke-width="2"`)
    })
  })
})

describe('圓餅與環圈經 buildSvg 分派', () => {
  // 圓餅與環圈的漸層細節由 tests/exportSvgPieGradient.test.ts 驗證
  it.each(['pie', 'donut'] as const)('%s 在 gradient 風格下每列一個漸層', type => {
    const svg = buildSvg('T', 'u', ROWS, { colors: COLORS, style: 'gradient', chartType: type })
    expect(svg.match(/<linearGradient/g)).toHaveLength(3)
    expect(svg).toContain('url(#svg-grad-0)')
  })
})

describe('safeIdPrefix 與 gradientId', () => {
  it('淨化與預設值', () => {
    expect(safeIdPrefix(undefined)).toBe('svg-grad')
    expect(safeIdPrefix('')).toBe('svg-grad')
    expect(safeIdPrefix('a b')).toBe('a-b')
    expect(safeIdPrefix('1x')).toBe('g1x')
    expect(gradientId('a', 2)).toBe('a-2')
    expect(gradientId(undefined, 0)).toBe('svg-grad-0')
  })
})
