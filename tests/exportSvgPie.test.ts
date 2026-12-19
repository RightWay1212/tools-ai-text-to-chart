import { describe, expect, it } from 'vitest'
import { buildSvg } from '../src/lib/exportSvg'
import { buildPieSvg } from '../src/lib/exportSvgPie'

const colors = ['#111111', '#222222']
const pie = { colors, style: 'flat' as const, chartType: 'pie' as const }
const donut = { colors, style: 'flat' as const, chartType: 'donut' as const }

function wellFormed(svg: string): boolean {
  const stack: string[] = []
  const tags = svg.match(/<[^>]+>/g) ?? []
  for (const t of tags) {
    if ((t.match(/"/g) ?? []).length % 2 !== 0) return false
    const m = /^<(\/?)([a-zA-Z]+)/.exec(t)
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

const rows4 = [
  { label: '一月', value: 10 },
  { label: '二月', value: 20 },
  { label: '三月', value: 40 },
  { label: '四月', value: 30 },
]

const count = (svg: string, needle: string) => svg.split(needle).length - 1
const paths = (svg: string) => Array.from(svg.matchAll(/<path class="slice" d="([^"]+)"/g)).map(m => m[1])

describe('buildPieSvg 圓餅', () => {
  it('4 列：4 個扇形與 4 個色塊，含標題、單位、標籤與數值，不含長條', () => {
    const svg = buildPieSvg('月營收', '萬元', rows4, pie)
    expect(count(svg, '<path class="slice"')).toBe(4)
    expect(count(svg, '<rect class="swatch"')).toBe(4)
    expect(svg).toContain('月營收')
    for (const s of ['一月', '二月', '三月', '四月', '10萬元', '20萬元', '40萬元', '30萬元']) {
      expect(svg).toContain(s)
    }
    expect(svg).not.toContain('class="bar"')
    expect(svg).not.toContain('NaN')
    expect(wellFormed(svg)).toBe(true)
  })

  it('viewBox 恆為 0 0 640 400，與列數無關', () => {
    for (const n of [0, 1, 4, 20, 30]) {
      const rows = Array.from({ length: n }, (_, i) => ({ label: String(i), value: i + 1 }))
      expect(buildPieSvg('t', '', rows, pie)).toContain('viewBox="0 0 640 400"')
      expect(buildPieSvg('t', '', rows, donut)).toContain('viewBox="0 0 640 400"')
    }
  })

  it('第一個扇形從正上方開始，各扇形角度總和為 360°', () => {
    const ds = paths(buildPieSvg('t', '', rows4, pie))
    expect(ds).toHaveLength(4)
    const ang = (x: number, y: number) => ((Math.atan2(x - 190, 212 - y) * 180) / Math.PI + 360) % 360
    let sum = 0
    ds.forEach((d, i) => {
      const m = /^M 190 212 L ([^ ]+) ([^ ]+) A 110 110 0 ([01]) 1 ([^ ]+) ([^ ]+) Z$/.exec(d)
      expect(m).not.toBeNull()
      const g = m as RegExpExecArray
      const sx = Number(g[1])
      const sy = Number(g[2])
      if (i === 0) {
        expect(sx).toBeCloseTo(190, 1)
        expect(sy).toBeLessThan(212)
      }
      const sweep = (ang(Number(g[4]), Number(g[5])) - ang(sx, sy) + 360) % 360
      sum += sweep
    })
    expect(sum).toBeGreaterThan(359.9)
    expect(sum).toBeLessThan(360.1)
  })

  it('略過 0、負值、NaN、Infinity 的列，也不進圖例', () => {
    const svg = buildPieSvg(
      't',
      '',
      [
        { label: 'zero', value: 0 },
        { label: 'neg', value: -3 },
        { label: 'nan', value: NaN },
        { label: 'inf', value: Infinity },
        { label: 'ninf', value: -Infinity },
        { label: 'ok1', value: 4 },
        { label: 'ok2', value: 6 },
      ],
      pie,
    )
    expect(count(svg, 'class="slice"')).toBe(2)
    expect(count(svg, 'class="swatch"')).toBe(2)
    for (const s of ['zero', 'neg', 'nan', 'inf', 'ninf']) expect(svg).not.toContain('>' + s)
    expect(svg).toContain('ok1')
    expect(svg).not.toContain('NaN')
    expect(svg).not.toContain('Infinity')
  })

  it('空資料與全部無效：沒有扇形與色塊，仍有標題', () => {
    const sets = [
      [],
      [
        { label: 'a', value: 0 },
        { label: 'b', value: -1 },
        { label: 'c', value: NaN },
      ],
    ]
    for (const rows of sets) {
      for (const opt of [pie, donut]) {
        const svg = buildPieSvg('標題', 'u', rows, opt)
        expect(svg).not.toContain('class="slice"')
        expect(svg).not.toContain('class="swatch"')
        expect(svg).toContain('標題')
        expect(svg).not.toContain('NaN')
        expect(wellFormed(svg)).toBe(true)
      }
    }
  })

  it('單列有效：圓餅為 1 個 circle，沒有 path', () => {
    const svg = buildPieSvg('t', '', [{ label: 'a', value: 5 }], pie)
    expect(count(svg, '<circle class="slice"')).toBe(1)
    expect(svg).not.toContain('<path')
    expect(svg).toContain('r="110"')
    expect(svg).not.toContain('NaN')
    expect(svg).not.toContain('Infinity')
  })

  it('極大數值不會溢位成 NaN 或 Infinity', () => {
    const svg = buildPieSvg(
      't',
      '',
      [
        { label: 'a', value: 1.7e308 },
        { label: 'b', value: 1.7e308 },
      ],
      pie,
    )
    expect(count(svg, '<path class="slice"')).toBe(2)
    expect(svg).not.toContain('NaN')
  })
})

describe('buildPieSvg 環圈', () => {
  it('路徑含內弧，與圓餅不同，中間有空洞', () => {
    const dp = paths(buildPieSvg('t', '', rows4, donut))
    const pp = paths(buildPieSvg('t', '', rows4, pie))
    expect(dp).toHaveLength(4)
    for (const d of dp) expect(d).toContain('A 60 60')
    for (const d of pp) expect(d).not.toContain('A 60 60')
    expect(dp).not.toEqual(pp)
  })

  it('單列有效：1 個 circle，stroke-width 為 R - 60，沒有 path', () => {
    const svg = buildPieSvg('t', '', [{ label: 'a', value: 5 }], donut)
    expect(count(svg, '<circle class="slice"')).toBe(1)
    expect(svg).not.toContain('<path')
    expect(svg).toContain('stroke-width="50"')
    expect(svg).toContain('r="85"')
    expect(svg).toContain('fill="none"')
    expect(svg).not.toContain('NaN')
    expect(svg).not.toContain('Infinity')
  })

  it('單列有效的 outline：內外兩個描邊圓', () => {
    const svg = buildPieSvg('t', '', [{ label: 'a', value: 5 }], { colors, style: 'outline', chartType: 'donut' })
    expect(count(svg, '<circle')).toBe(2)
    expect(svg).toContain('r="110"')
    expect(svg).toContain('r="60"')
  })
})

describe('buildPieSvg 跳脫與風格', () => {
  it('標題、標籤、單位含特殊字元時已跳脫（圓餅與環圈）', () => {
    const nasty = '<b>&"\''
    for (const opt of [pie, donut]) {
      const svg = buildPieSvg(nasty, nasty, [{ label: nasty, value: 1 }], opt)
      expect(svg).not.toContain('<b>')
      expect(svg).toContain('&lt;')
      expect(svg).toContain('&amp;')
      expect(svg).toContain('&quot;')
      expect(svg).toContain('&apos;')
      expect(wellFormed(svg)).toBe(true)
    }
  })

  it('控制字元換成空白，長標籤截斷', () => {
    const svg = buildPieSvg('t', '', [{ label: 'a\u0001b一二三四五六七八九十', value: 1 }], pie)
    expect(svg).not.toContain('\u0001')
    expect(svg).toContain('a b一二三四五…')
  })

  it('flat 與 gradient 為單色加背景色分隔線', () => {
    for (const style of ['flat', 'gradient'] as const) {
      const svg = buildPieSvg('t', '', rows4, { colors, style, chartType: 'pie' })
      expect(svg).toContain('fill="#111111" stroke="#FFFFFF" stroke-width="2"')
      expect(svg).not.toContain('url(')
      expect(svg).not.toContain('<defs')
    }
  })

  it('outline 為空心加描邊', () => {
    const svg = buildPieSvg('t', '', rows4, { colors, style: 'outline', chartType: 'pie' })
    expect(svg).toContain('<path class="slice"')
    expect(svg).toContain('fill="none" stroke="#111111" stroke-width="2"')
  })

  it('配色循環，空配色用備用色', () => {
    const svg = buildPieSvg('t', '', rows4, pie)
    const fills = Array.from(svg.matchAll(/<rect class="swatch"[^>]*fill="([^"]+)"/g)).map(m => m[1])
    expect(fills).toEqual(['#111111', '#222222', '#111111', '#222222'])
    const e = buildPieSvg('t', '', rows4, { colors: [], style: 'flat', chartType: 'pie' })
    expect(e).toContain('fill="#0EA5E9"')
  })

  it('不含外部資源', () => {
    const svg = buildPieSvg('t', 'u', rows4, donut)
    expect(svg.split('http://www.w3.org/2000/svg').join('')).not.toContain('http')
    expect(svg).not.toContain('<script')
    expect(svg).not.toContain('foreignObject')
    expect(svg).not.toContain('href')
  })
})

describe('buildPieSvg 圖例列距', () => {
  it('20 列：相鄰文字 y 差至少 11.8，且都在 viewBox 內', () => {
    const rows = Array.from({ length: 20 }, (_, i) => ({ label: 'L' + i, value: i + 1 }))
    const svg = buildPieSvg('t', '', rows, pie)
    const ys = Array.from(svg.matchAll(/<text x="400" y="([^"]+)"/g)).map(m => Number(m[1]))
    expect(ys).toHaveLength(20)
    for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(11.79)
    for (const y of ys) {
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(400)
    }
  })

  it('11 列以內列距為 20', () => {
    const rows = Array.from({ length: 5 }, (_, i) => ({ label: 'L' + i, value: i + 1 }))
    const svg = buildPieSvg('t', '', rows, pie)
    const ys = Array.from(svg.matchAll(/<text x="400" y="([^"]+)"/g)).map(m => Number(m[1]))
    expect(ys).toEqual([110, 130, 150, 170, 190])
  })
})

describe('buildSvg 分派到圓餅與環圈', () => {
  it('pie 與 donut 由 buildPieSvg 輸出', () => {
    expect(buildSvg('t', '', rows4, pie)).toBe(buildPieSvg('t', '', rows4, pie))
    expect(buildSvg('t', '', rows4, donut)).toBe(buildPieSvg('t', '', rows4, donut))
  })
})
