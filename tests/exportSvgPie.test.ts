import { describe, expect, it } from 'vitest'
import { buildSvg } from '../src/lib/exportSvg'
import { buildPieSvg } from '../src/lib/exportSvgPie'
import { BG_COLOR, FONT, H, TEXT_COLOR, TITLE_COLOR, W } from '../src/lib/svgCommon'

const colors3 = ['#111111', '#222222', '#333333']
const rows3 = [
  { label: 'A', value: 10 },
  { label: 'B', value: 20 },
  { label: 'C', value: 30 },
]
const one = [{ label: 'a', value: 5 }]

type Style = 'flat' | 'outline'
const make = (kind: 'pie' | 'donut', style: Style, rows = rows3, cs: readonly string[] = colors3) =>
  buildPieSvg('T', 'u', rows, { colors: cs, style, chartType: kind })

const count = (svg: string, needle: string) => svg.split(needle).length - 1
const arr = (n: number) => Array.from({ length: n }, (_, i) => ({ label: `r${i}`, value: i + 1 }))
const swatchYs = (svg: string) =>
  Array.from(svg.matchAll(/class="swatch" x="380" y="([^"]+)"/g)).map(m => Number(m[1]))

describe('圓餅與環圈 flat 回歸（逐字）', () => {
  it('flat 環圈三列輸出逐字相同', () => {
    const expected = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${FONT}">`,
      '<title>T</title>',
      `<rect x="0" y="0" width="${W}" height="${H}" fill="${BG_COLOR}"/>`,
      `<text x="48" y="32" font-size="20" font-weight="600" fill="${TITLE_COLOR}">T</text>`,
      `<text x="48" y="56" font-size="12" fill="${TEXT_COLOR}">u</text>`,
      '<path class="slice" d="M 190 102 A 110 110 0 0 1 285.26 157 L 241.96 182 A 60 60 0 0 0 190 152 Z" fill="#111111" stroke="#FFFFFF" stroke-width="2"/>',
      '<path class="slice" d="M 285.26 157 A 110 110 0 0 1 190 322 L 190 272 A 60 60 0 0 0 241.96 182 Z" fill="#222222" stroke="#FFFFFF" stroke-width="2"/>',
      '<path class="slice" d="M 190 322 A 110 110 0 0 1 190 102 L 190 152 A 60 60 0 0 0 190 272 Z" fill="#333333" stroke="#FFFFFF" stroke-width="2"/>',
      '<rect class="swatch" x="380" y="100" width="12" height="12" rx="2" fill="#111111"/>',
      `<text x="400" y="110" font-size="12" fill="${TEXT_COLOR}">A  10u</text>`,
      '<rect class="swatch" x="380" y="120" width="12" height="12" rx="2" fill="#222222"/>',
      `<text x="400" y="130" font-size="12" fill="${TEXT_COLOR}">B  20u</text>`,
      '<rect class="swatch" x="380" y="140" width="12" height="12" rx="2" fill="#333333"/>',
      `<text x="400" y="150" font-size="12" fill="${TEXT_COLOR}">C  30u</text>`,
      '</svg>',
    ].join('\n')
    expect(make('donut', 'flat')).toBe(expected)
  })

  it.each(['pie', 'donut'] as const)('%s：flat 與 outline 沒有 defs 與 url(#', kind => {
    for (const style of ['flat', 'outline'] as const) {
      const svg = make(kind, style)
      expect(svg).not.toContain('<defs')
      expect(svg).not.toContain('url(#')
    }
  })

  it('flat 圓餅：扇形為單色加白色分隔線，圖例色塊為單色', () => {
    const svg = make('pie', 'flat')
    expect(count(svg, 'class="slice"')).toBe(3)
    expect(svg).toContain('fill="#222222" stroke="#FFFFFF" stroke-width="2"')
    expect(svg).toContain('class="swatch" x="380" y="120" width="12" height="12" rx="2" fill="#222222"')
  })

  it('outline：扇形與色塊為空心加描邊', () => {
    const svg = make('donut', 'outline')
    expect(svg).toContain('fill="none" stroke="#111111" stroke-width="2"')
    expect(count(svg, 'fill="none"')).toBe(6)
  })

  it('單一扇形：圓餅為 circle，flat 環圈為粗 stroke，outline 環圈有內外兩圈', () => {
    const pie = make('pie', 'flat', one)
    expect(pie).toContain('<circle class="slice" cx="190" cy="212" r="110" fill="#111111"/>')
    const donut = make('donut', 'flat', one)
    expect(donut).toContain('r="85" fill="none" stroke="#111111" stroke-width="50"')
    expect(donut).not.toContain('fill-rule')
    const ring = make('donut', 'outline', one)
    expect(ring).toContain('class="slice-inner"')
    expect(ring).toContain('r="60" fill="none" stroke="#111111" stroke-width="2"')
  })

  it('空資料、全 0、全負值：沒有扇形與圖例，仍有標題', () => {
    const bad = [
      { label: 'a', value: 0 },
      { label: 'b', value: -3 },
      { label: 'c', value: Number.NaN },
      { label: 'd', value: Number.POSITIVE_INFINITY },
    ]
    for (const rows of [[], bad]) {
      const svg = make('pie', 'flat', rows)
      expect(svg).toContain('<title>T</title>')
      expect(svg).not.toContain('class="slice"')
      expect(svg).not.toContain('class="swatch"')
      expect(svg).not.toMatch(/NaN|Infinity/)
    }
  })

  it('色數少於列數時循環；空色盤用備用色', () => {
    const four = [...rows3, { label: 'D', value: 40 }]
    expect(make('pie', 'flat', four)).toContain('fill="#111111" stroke="#FFFFFF"')
    expect(count(make('pie', 'flat', four), 'fill="#111111"')).toBe(4)
    expect(make('pie', 'flat', rows3, [])).toContain('fill="#0EA5E9"')
  })

  it('標題、標籤、單位的特殊字元已跳脫', () => {
    const t = '<b>&"\''
    const svg = buildPieSvg(t, t, [{ label: t, value: 5 }], { colors: colors3, style: 'flat', chartType: 'pie' })
    expect(svg).not.toContain('<b>')
    expect(svg).toContain('&lt;')
    expect(svg).toContain('&amp;')
    expect(svg).toContain('&quot;')
  })
})

describe('圓餅與環圈既有行為（還原自原檔）', () => {
  it('viewBox 恆為 0 0 640 400', () => {
    for (const kind of ['pie', 'donut'] as const) {
      for (const rows of [[], rows3, one, arr(25)]) {
        expect(make(kind, 'flat', rows)).toContain('viewBox="0 0 640 400"')
      }
    }
  })

  it('第一個扇形從 12 點鐘方向起算，最後一個扇形收在起點（角度總和 360°）', () => {
    const svg = make('pie', 'flat')
    expect(svg).toContain('d="M 190 212 L 190 102 A 110 110 0 0 1 285.26 157 Z"')
    expect(svg).toContain('A 110 110 0 0 1 190 102 Z"')
    const donut = make('donut', 'flat')
    expect(donut).toContain('d="M 190 102 A 110 110 0 0 1 285.26 157')
  })

  it('略過 0、負值、NaN、Infinity，且不進圖例', () => {
    const rows = [
      { label: 'good1', value: 10 },
      { label: 'skip-zero', value: 0 },
      { label: 'skip-neg', value: -3 },
      { label: 'skip-nan', value: Number.NaN },
      { label: 'skip-inf', value: Number.POSITIVE_INFINITY },
      { label: 'good2', value: 30 },
    ]
    for (const kind of ['pie', 'donut'] as const) {
      const svg = make(kind, 'flat', rows)
      expect(count(svg, 'class="slice"')).toBe(2)
      expect(count(svg, 'class="swatch"')).toBe(2)
      expect(svg).not.toContain('skip-')
      expect(svg).toContain('good1')
      expect(svg).toContain('good2')
      expect(svg).not.toMatch(/NaN|Infinity/)
    }
  })

  it('極大數值（1.7e308）不溢位，座標仍是有限數字', () => {
    const rows = [
      { label: 'a', value: 1.7e308 },
      { label: 'b', value: 1.7e308 },
    ]
    for (const kind of ['pie', 'donut'] as const) {
      const svg = make(kind, 'flat', rows)
      expect(count(svg, 'class="slice"')).toBe(2)
      expect(svg).not.toMatch(/NaN|Infinity/)
    }
  })

  it('環圈路徑含內弧，且與圓餅不同', () => {
    const pie = make('pie', 'flat')
    const donut = make('donut', 'flat')
    expect(donut).toContain('A 60 60')
    expect(pie).not.toContain('A 60 60')
    expect(donut).not.toBe(pie)
  })

  it('控制字元轉空白，長標籤截斷', () => {
    const svg = make('pie', 'flat', [
      { label: 'a\u0001b', value: 5 },
      { label: 'ABCDEFGHIJ', value: 5 },
    ])
    expect(svg).toContain('>a b  5u<')
    expect(svg).not.toContain('\u0001')
    expect(svg).toContain('ABCDEFGH…')
    expect(svg).not.toContain('ABCDEFGHI')
  })

  it('不含外部資源', () => {
    for (const kind of ['pie', 'donut'] as const) {
      for (const style of ['flat', 'outline'] as const) {
        const svg = make(kind, style).replace(' xmlns="http://www.w3.org/2000/svg"', '')
        expect(svg).not.toMatch(/https?:|<script|foreignObject|href/)
      }
    }
  })

  it('圖例 20 列：列距縮小，色塊都在 viewBox 內', () => {
    const ys = swatchYs(make('pie', 'flat', arr(20)))
    expect(ys).toHaveLength(20)
    expect(ys[0]).toBe(100)
    expect(ys[1]).toBeCloseTo(111.8, 5)
    for (const y of ys) expect(y + 12).toBeLessThanOrEqual(H)
  })

  it('11 列以內列距為 20', () => {
    const ys = swatchYs(make('donut', 'flat', arr(11)))
    expect(ys).toEqual(Array.from({ length: 11 }, (_, i) => 100 + i * 20))
  })

  it('buildSvg 的 pie 與 donut 分派到 buildPieSvg', () => {
    for (const kind of ['pie', 'donut'] as const) {
      for (const style of ['flat', 'outline'] as const) {
        expect(buildSvg('T', 'u', rows3, { colors: colors3, style, chartType: kind })).toBe(make(kind, style))
      }
    }
  })

  it('空色盤與配色循環（超過色數的列）', () => {
    const svg = make('donut', 'flat', arr(4), [])
    expect(count(svg, 'fill="#0EA5E9"')).toBe(8)
    const cyc = make('pie', 'flat', arr(6))
    expect(count(cyc, 'fill="#333333" stroke="#FFFFFF"')).toBe(2)
  })
})
