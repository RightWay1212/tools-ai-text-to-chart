import { describe, expect, it } from 'vitest'
import { buildSvg, type SvgOptions, type SvgRow } from '../src/lib/exportSvg'
import { FALLBACK_COLOR } from '../src/lib/svgCommon'

const COLORS = ['#111111', '#222222', '#333333', '#444444', '#555555']
const ROWS: SvgRow[] = [
  { label: 'A', value: 10 },
  { label: 'B', value: 20 },
  { label: 'C', value: 30 },
]
type Kind = 'line' | 'area'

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

const allIds = (svg: string) => [...svg.matchAll(/ id="([^"]*)"/g)].map(m => m[1])
const GRAD_RE =
  /<linearGradient id="([^"]+)"([^>]*)><stop offset="0" stop-color="([^"]*)"\/><stop offset="1" stop-color="([^"]*)"\/><\/linearGradient>/g
const gradients = (svg: string) =>
  [...svg.matchAll(GRAD_RE)].map(m => ({ id: m[1], attrs: m[2], from: m[3], to: m[4] }))
const polyline = (svg: string) => /<polyline class="line"[^>]*>/.exec(svg)?.[0] ?? ''
const polygon = (svg: string) => /<polygon class="area"[^>]*>/.exec(svg)?.[0] ?? ''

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

describe('flat 與 outline 回歸（逐字）', () => {
  const two: SvgRow[] = [
    { label: 'A', value: 10 },
    { label: 'B', value: 20 },
  ]
  const base = { colors: COLORS.slice(0, 3) }

  it('flat 折線與面積沒有 defs，路徑與填色維持單色', () => {
    const l = buildSvg('T', '', two, { ...base, style: 'flat', chartType: 'line' })
    expect(l).not.toContain('<defs')
    expect(l).not.toContain('url(#')
    expect(l).toContain(
      '<polyline class="line" points="190,212 474,88" fill="none" stroke="#111111" stroke-width="2" stroke-linejoin="round"/>',
    )
    const a = buildSvg('T', '', two, { ...base, style: 'flat', chartType: 'area' })
    expect(a).not.toContain('<defs')
    expect(a).toContain(
      '<polygon class="area" points="190,212 474,88 474,336 190,336" fill="#111111" fill-opacity="0.2"/>',
    )
  })

  it('outline 折線與面積沒有 defs，面積不填色，點為白底描邊', () => {
    const l = buildSvg('T', '', two, { ...base, style: 'outline', chartType: 'line' })
    expect(l).not.toContain('<defs')
    expect(l).not.toContain('url(#')
    expect(l).toContain('stroke="#111111" stroke-width="2" stroke-linejoin="round"')
    const a = buildSvg('T', '', two, { ...base, style: 'outline', chartType: 'area' })
    expect(a).not.toContain('<defs')
    expect(a).not.toContain('class="area"')
    expect(a).toContain('r="4" fill="#FFFFFF" stroke="#111111" stroke-width="2"')
  })

  it('gradient 與 flat 除 defs、描邊、填色外逐字相同（折線）', () => {
    const flat = buildSvg('T', 'u', ROWS, { ...base, style: 'flat', chartType: 'line' })
    const stripped = make('line')
      .replace(/<defs>[\s\S]*?<\/defs>\n/, '')
      .replace('stroke="url(#svg-grad-line)"', 'stroke="#111111"')
    expect(stripped).toBe(flat)
  })

  it('gradient 與 flat 除 defs、填色與透明度外逐字相同（面積）', () => {
    const flat = buildSvg('T', 'u', ROWS, { ...base, style: 'flat', chartType: 'area' })
    const stripped = make('area')
      .replace(/<defs>[\s\S]*?<\/defs>\n/, '')
      .replace('fill="url(#svg-grad-0)" fill-opacity="0.8"', 'fill="#111111" fill-opacity="0.2"')
    expect(stripped).toBe(flat)
  })
})

describe('折線漸層', () => {
  it('一個橫向 userSpaceOnUse 漸層，polyline 指向它，defs 在 title 之後、背景之前', () => {
    const svg = make('line')
    expect(svg.match(/<linearGradient/g)).toHaveLength(1)
    expect(svg.match(/<stop /g)).toHaveLength(2)
    const gs = gradients(svg)
    expect(gs).toHaveLength(1)
    expect(gs[0].attrs).toContain('gradientUnits="userSpaceOnUse"')
    expect(gs[0].attrs).toContain('x1="48"')
    expect(gs[0].attrs).toContain('x2="616"')
    expect(gs[0].attrs).toContain('y2="0"')
    expect(polyline(svg)).toContain(`stroke="url(#${gs[0].id})"`)
    expect(svg).not.toContain('class="area"')
    expect(svg.indexOf('<defs>')).toBeGreaterThan(svg.indexOf('</title>'))
    expect(svg.indexOf('</defs>')).toBeLessThan(svg.indexOf('<rect x="0"'))
    expect(wellFormed(svg)).toBe(true)
  })

  it('起訖色為 colors[0] 到 colors[1 % n]；點維持 colors[0]', () => {
    const g = gradients(make('line', ROWS, { colors: COLORS }))[0]
    expect(g.from).toBe(COLORS[0])
    expect(g.to).toBe(COLORS[1])
    expect(make('line')).toContain('r="4" fill="#111111"')
  })
})

describe('面積漸層', () => {
  it('polygon 填垂直漸層、透明度 0.8，polyline 描邊為 colors[0]', () => {
    const svg = make('area')
    const gs = gradients(svg)
    expect(gs).toHaveLength(1)
    expect(gs[0].attrs).toContain('x2="0" y2="1"')
    expect(gs[0].attrs).not.toContain('userSpaceOnUse')
    expect(polygon(svg)).toContain(`fill="url(#${gs[0].id})" fill-opacity="0.8"`)
    expect(polyline(svg)).toContain('stroke="#111111"')
    expect(polyline(svg)).not.toContain('url(')
    expect(wellFormed(svg)).toBe(true)
  })

  it('起訖色為 colors[0] 到 colors[2 % n]', () => {
    expect(gradients(make('area', ROWS, { colors: COLORS }))[0].to).toBe(COLORS[2])
  })
})

describe('色彩數量邊界', () => {
  it('1 色兩端同色；2 色面積終色回到 colors[0]；空陣列用 FALLBACK_COLOR', () => {
    const one = gradients(make('line', ROWS, { colors: ['#abcdef'] }))[0]
    expect([one.from, one.to]).toEqual(['#abcdef', '#abcdef'])
    const oneArea = gradients(make('area', ROWS, { colors: ['#abcdef'] }))[0]
    expect([oneArea.from, oneArea.to]).toEqual(['#abcdef', '#abcdef'])
    const two = gradients(make('area', ROWS, { colors: ['#111111', '#222222'] }))[0]
    expect(two.to).toBe('#111111')
    for (const kind of ['line', 'area'] as const) {
      const e = gradients(make(kind, ROWS, { colors: [] }))[0]
      expect([e.from, e.to]).toEqual([FALLBACK_COLOR, FALLBACK_COLOR])
    }
  })

  it('顏色經跳脫', () => {
    const svg = make('line', ROWS, { colors: ['a"b'] })
    expect(svg).toContain('a&quot;b')
    expect(svg).not.toContain('a"b')
  })
})

describe('全部 Y 值相同', () => {
  it.each([5, 0])('值為 %s 時不丟錯誤，折線仍使用 userSpaceOnUse 漸層', v => {
    const rows: SvgRow[] = [
      { label: 'a', value: v },
      { label: 'b', value: v },
      { label: 'c', value: v },
    ]
    for (const kind of ['line', 'area'] as const) {
      const svg = make(kind, rows)
      expect(svg).not.toMatch(/NaN|Infinity/)
      expect(wellFormed(svg)).toBe(true)
    }
    expect(gradients(make('line', rows))[0].attrs).toContain('userSpaceOnUse')
  })
})

describe('id 與前綴', () => {
  it.each(['line', 'area'] as const)('%s：預設前綴與不同前綴的 id 集合不相交', kind => {
    const ids = allIds(make(kind))
    expect(ids).toEqual([kind === 'line' ? 'svg-grad-line' : 'svg-grad-0'])
    const a = new Set(allIds(make(kind, ROWS, { idPrefix: 'a' })))
    const b = allIds(make(kind, ROWS, { idPrefix: 'b' }))
    expect(a.size).toBe(1)
    expect(b.some(id => a.has(id))).toBe(false)
  })

  it.each(['line', 'area'] as const)('%s：特殊字元前綴被淨化，空字串退回預設值', kind => {
    const evil = 'x" onload="y'
    const svg = make(kind, ROWS, { idPrefix: evil })
    expect(svg).not.toContain(evil)
    expect(svg).not.toContain('onload="y')
    allIds(svg).forEach(id => expect(id).toMatch(/^[A-Za-z0-9_-]+$/))
    expect(wellFormed(svg)).toBe(true)
    expect(allIds(make(kind, ROWS, { idPrefix: '' }))[0]).toBe(
      kind === 'line' ? 'svg-grad-line' : 'svg-grad-0',
    )
  })
})

describe('跳脫與邊界', () => {
  it.each(['line', 'area'] as const)('%s：標題、標籤、單位含特殊字元仍合法', kind => {
    const t = '<b>&"\''
    const svg = make(kind, [
      { label: t, value: 5 },
      { label: t, value: 8 },
    ], {}, t, t)
    expect(svg).not.toContain('<b>')
    expect(svg).toContain('&lt;')
    expect(svg).toContain('&amp;')
    expect(svg).toContain('&quot;')
    expect(svg).toContain('&apos;')
    expect(wellFormed(svg)).toBe(true)
  })

  it.each(['line', 'area'] as const)('%s：空資料與單點沒有 defs，不丟錯誤', kind => {
    const empty = make(kind, [])
    expect(empty).not.toContain('<defs')
    expect(wellFormed(empty)).toBe(true)
    const one = make(kind, [{ label: 'a', value: 5 }])
    expect(one).not.toContain('<defs')
    expect(one).not.toContain('url(#')
    expect(one).toContain('<circle')
    expect(wellFormed(one)).toBe(true)
  })

  it.each(['line', 'area'] as const)('%s：NaN、Infinity 與負值不會出現在輸出', kind => {
    const svg = make(kind, [
      { label: 'a', value: Number.NaN },
      { label: 'b', value: Number.POSITIVE_INFINITY },
      { label: 'c', value: -5 },
      { label: 'd', value: 3 },
    ])
    expect(svg).not.toMatch(/NaN|Infinity/)
    expect(wellFormed(svg)).toBe(true)
  })

  it('不含外部資源與腳本', () => {
    for (const kind of ['line', 'area'] as const) {
      const svg = make(kind)
      expect(svg.split('http://www.w3.org/2000/svg').join('')).not.toContain('http')
      expect(svg).not.toContain('<script')
      expect(svg).not.toContain('href')
    }
  })
})

describe('非目標不動', () => {
  // 圓餅與環圈的漸層已於 ROADMAP 6b 第三步實作，細節由 tests/exportSvgPieGradient.test.ts 驗證
  it.each(['pie', 'donut'] as const)('%s 在 gradient 風格下改由圓餅漸層輸出，每列一個漸層', type => {
    const svg = buildSvg('T', 'u', ROWS, { colors: COLORS, style: 'gradient', chartType: type })
    expect(svg.match(/<linearGradient/g)).toHaveLength(3)
  })
})
