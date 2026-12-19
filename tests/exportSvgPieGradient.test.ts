import { describe, expect, it } from 'vitest'
import { buildSvg } from '../src/lib/exportSvg'
import { buildPieSvg } from '../src/lib/exportSvgPie'
import { FALLBACK_COLOR } from '../src/lib/svgCommon'

const colors3 = ['#111111', '#222222', '#333333']
const colors5 = ['#111111', '#222222', '#333333', '#444444', '#555555']
const rows4 = [
  { label: '一月', value: 10 },
  { label: '二月', value: 20 },
  { label: '三月', value: 40 },
  { label: '四月', value: 30 },
]
const one = [{ label: 'a', value: 5 }]

type Kind = 'pie' | 'donut'
const opt = (chartType: Kind, cs: readonly string[] = colors3, idPrefix?: string) => ({
  colors: cs,
  style: 'gradient' as const,
  chartType,
  idPrefix,
})
const make = (kind: Kind, rows = rows4, cs: readonly string[] = colors3, idPrefix?: string, title = 't', unit = '') =>
  buildPieSvg(title, unit, rows, opt(kind, cs, idPrefix))

const count = (svg: string, needle: string) => svg.split(needle).length - 1
const ids = (svg: string) => Array.from(svg.matchAll(/ id="([^"]+)"/g)).map(m => m[1])
const urls = (svg: string) => Array.from(svg.matchAll(/url[(]#([^)]+)[)]/g)).map(m => m[1])
const sliceFills = (svg: string) =>
  Array.from(svg.matchAll(/<(?:path|circle) class="slice"[^>]*? fill="url[(]#([^)]+)[)]"/g)).map(m => m[1])
const swatchFills = (svg: string) =>
  Array.from(svg.matchAll(/<rect class="swatch"[^>]*? fill="url[(]#([^)]+)[)]"/g)).map(m => m[1])
const stops = (svg: string) =>
  Array.from(
    svg.matchAll(
      /<linearGradient id="([^"]+)"[^>]*><stop offset="0" stop-color="([^"]+)"[/]><stop offset="1" stop-color="([^"]+)"[/]>/g,
    ),
  ).map(m => ({ id: m[1], from: m[2], to: m[3] }))

function wellFormed(svg: string): boolean {
  const stack: string[] = []
  const tags = svg.match(/<[^>]+>/g) ?? []
  for (const t of tags) {
    if ((t.match(/"/g) ?? []).length % 2 !== 0) return false
    const m = /^<([/]?)([a-zA-Z]+)/.exec(t)
    if (!m) return false
    if (t.endsWith('/>')) continue
    if (m[1] === '/') {
      if (stack.pop() !== m[2]) return false
    } else {
      stack.push(m[2])
    }
  }
  return stack.length === 0 && !svg.replace(/<[^>]+>/g, '').includes('<')
}

describe('圓餅與環圈漸層', () => {
  for (const kind of ['pie', 'donut'] as const) {
    it(`${kind}：4 個漸層，扇形 fill 都指到存在的 id，保留白色分隔線`, () => {
      const svg = make(kind)
      expect(count(svg, '<linearGradient')).toBe(4)
      expect(count(svg, '<defs>')).toBe(1)
      const defined = ids(svg)
      const fills = sliceFills(svg)
      expect(fills).toHaveLength(4)
      for (const f of fills) expect(defined).toContain(f)
      expect(count(svg, 'stroke="#FFFFFF" stroke-width="2"')).toBe(4)
      expect(wellFormed(svg)).toBe(true)
      if (kind === 'donut') {
        for (const m of svg.matchAll(/<path class="slice" d="([^"]+)"/g)) expect(m[1]).toContain('A 60 60')
      }
    })
  }

  it('背景 rect 在 defs 之前，defs 在扇形之前', () => {
    const svg = make('pie')
    expect(svg.indexOf('<rect x="0"')).toBeLessThan(svg.indexOf('<defs>'))
    expect(svg.indexOf('</defs>')).toBeLessThan(svg.indexOf('class="slice"'))
  })

  it.each(['pie', 'donut'] as const)('%s：圖例色塊與扇形共用 id，沒有多餘或缺少的定義', kind => {
    const svg = make(kind)
    const slices = sliceFills(svg)
    expect(swatchFills(svg)).toEqual(slices)
    const defined = ids(svg)
    expect(new Set(defined).size).toBe(defined.length)
    expect(new Set(urls(svg))).toEqual(new Set(defined))
  })
})

describe('色彩對應', () => {
  it('5 色：第 0 個為 colors[0] 到 colors[2]，第 4 個為 colors[4] 到 colors[1]', () => {
    const rows = Array.from({ length: 5 }, (_, i) => ({ label: `r${i}`, value: i + 1 }))
    const gs = stops(make('pie', rows, colors5))
    expect(gs).toHaveLength(5)
    expect([gs[0].from, gs[0].to]).toEqual([colors5[0], colors5[2]])
    expect([gs[4].from, gs[4].to]).toEqual([colors5[4], colors5[1]])
  })

  it('列數多於色數時循環', () => {
    const gs = stops(make('donut', rows4, colors3))
    expect([gs[3].from, gs[3].to]).toEqual([colors3[0], colors3[2]])
    expect([gs[1].from, gs[1].to]).toEqual([colors3[1], colors3[0]])
  })

  it('1 色兩端同色，2 色第 0 個終色為 colors[0]，空陣列用 FALLBACK_COLOR', () => {
    const g1 = stops(make('pie', rows4, ['#abcdef']))
    g1.forEach(g => expect([g.from, g.to]).toEqual(['#abcdef', '#abcdef']))
    const g2 = stops(make('pie', rows4, ['#111111', '#222222']))
    expect(g2[0].to).toBe('#111111')
    const g0 = stops(make('pie', rows4, []))
    g0.forEach(g => expect([g.from, g.to]).toEqual([FALLBACK_COLOR, FALLBACK_COLOR]))
  })
})

describe('單一扇形', () => {
  it('圓餅：1 個 circle 加漸層 fill，沒有描邊', () => {
    const svg = make('pie', one)
    expect(count(svg, '<circle class="slice"')).toBe(1)
    expect(count(svg, '<linearGradient')).toBe(1)
    expect(sliceFills(svg)).toEqual(['svg-grad-0'])
    expect(svg).not.toContain('stroke-width')
  })

  it('環圈：1 個 evenodd path，沒有粗 stroke', () => {
    const svg = make('donut', one)
    expect(count(svg, '<path class="slice"')).toBe(1)
    expect(svg).toContain('fill-rule="evenodd"')
    expect(count(svg, '<linearGradient')).toBe(1)
    expect(sliceFills(svg)).toEqual(['svg-grad-0'])
    expect(svg).not.toContain('stroke-width')
    expect(wellFormed(svg)).toBe(true)
  })
})

describe('邊界', () => {
  const bad = [
    { label: 'a', value: 0 },
    { label: 'b', value: -3 },
    { label: 'c', value: Number.NaN },
    { label: 'd', value: Number.POSITIVE_INFINITY },
  ]
  it.each(['pie', 'donut'] as const)('%s：空資料與無效資料沒有 defs，仍有標題', kind => {
    for (const rows of [[], bad]) {
      const svg = make(kind, rows, colors3, undefined, 'T')
      expect(svg).not.toContain('<defs')
      expect(svg).not.toContain('url(#')
      expect(svg).toContain('<title>T</title>')
      expect(svg).not.toMatch(/NaN|Infinity/)
      expect(wellFormed(svg)).toBe(true)
    }
  })

  it('含無效列時只為有效列建立漸層', () => {
    const svg = make('pie', [...bad, { label: 'ok', value: 7 }])
    expect(count(svg, '<linearGradient')).toBe(1)
    expect(svg).not.toMatch(/NaN|Infinity/)
  })
})

describe('id 前綴', () => {
  it.each(['pie', 'donut'] as const)('%s：預設前綴為 svg-grad-N', kind => {
    expect(ids(make(kind))).toEqual(['svg-grad-0', 'svg-grad-1', 'svg-grad-2', 'svg-grad-3'])
  })

  it.each(['pie', 'donut'] as const)('%s：特殊字元前綴被淨化，空字串退回預設值', kind => {
    const evil = 'x" onload="y'
    const svg = make(kind, rows4, colors3, evil)
    expect(svg).not.toContain(evil)
    expect(svg).not.toContain('onload="y')
    ids(svg).forEach(id => expect(id).toMatch(/^[A-Za-z0-9_-]+$/))
    expect(wellFormed(svg)).toBe(true)
    expect(ids(make(kind, rows4, colors3, ''))[0]).toBe('svg-grad-0')
  })

  it('不同前綴的 id 集合不相交', () => {
    const a = new Set(ids(make('pie', rows4, colors3, 'a')))
    const b = ids(make('pie', rows4, colors3, 'b'))
    expect(a.size).toBe(4)
    expect(b.some(id => a.has(id))).toBe(false)
  })
})

describe('跳脫', () => {
  it.each(['pie', 'donut'] as const)('%s：標題、標籤、單位含特殊字元仍合法', kind => {
    const t = '<b>&"\''
    const svg = make(
      kind,
      [
        { label: t, value: 5 },
        { label: t, value: 8 },
      ],
      colors3,
      undefined,
      t,
      t,
    )
    expect(svg).not.toContain('<b>')
    expect(svg).toContain('&lt;')
    expect(svg).toContain('&amp;')
    expect(svg).toContain('&quot;')
    expect(svg).toContain('&apos;')
    expect(wellFormed(svg)).toBe(true)
  })
})

describe('分派與其他圖表', () => {
  it.each(['pie', 'donut'] as const)('buildSvg 的 %s 與 buildPieSvg 輸出相同', kind => {
    expect(buildSvg('t', '', rows4, opt(kind))).toBe(make(kind))
  })

  it.each(['bar', 'hbar', 'line', 'area'] as const)('%s 不會輸出圓餅扇形', kind => {
    const svg = buildSvg('t', '', rows4, { colors: colors3, style: 'gradient', chartType: kind })
    expect(svg).not.toContain('class="slice"')
    expect(svg).not.toContain('class="swatch"')
  })
})
