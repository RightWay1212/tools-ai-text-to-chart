import { describe, expect, it } from 'vitest'
import { buildSvg } from '../src/lib/exportSvg'

const colors = ['#111111', '#222222']
const line = { colors, style: 'flat' as const, chartType: 'line' as const }
const area = { colors, style: 'flat' as const, chartType: 'area' as const }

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

const circles = (svg: string) =>
  Array.from(svg.matchAll(/<circle class="point" cx="([^"]+)" cy="([^"]+)"/g)).map(m => ({
    x: Number(m[1]),
    y: Number(m[2]),
  }))

const rows4 = [
  { label: '一月', value: 10 },
  { label: '二月', value: 20 },
  { label: '三月', value: 40 },
  { label: '四月', value: 30 },
]

describe('buildSvg 折線圖（line）', () => {
  it('內容：1 條折線、4 個點、無面積；最大值在 PLOT_TOP，x 遞增', () => {
    const svg = buildSvg('月營收', '萬元', rows4, line)
    expect(svg.match(/<polyline class="line"/g)).toHaveLength(1)
    const c = circles(svg)
    expect(c).toHaveLength(4)
    expect(svg).not.toContain('class="area"')
    expect(c[2].y).toBe(88)
    expect(Math.min(...c.map(p => p.y))).toBe(88)
    for (let i = 1; i < c.length; i++) expect(c[i].x).toBeGreaterThan(c[i - 1].x)
    expect(svg).toContain('月營收')
    expect(svg).toContain('y1="336"')
    for (const s of ['一月', '二月', '三月', '四月', '10萬元', '20萬元', '40萬元', '30萬元']) {
      expect(svg).toContain(s)
    }
    expect(wellFormed(svg)).toBe(true)
  })

  it('面積圖：有閉合到 X 軸的 polygon 與折線', () => {
    const svg = buildSvg('t', '', rows4, area)
    const m = /<polygon class="area" points="([^"]+)" fill="#111111" fill-opacity="0.2"\/>/.exec(svg)
    expect(m).not.toBeNull()
    const pts = (m as RegExpExecArray)[1].split(' ')
    expect(pts).toHaveLength(6)
    expect(pts[4].endsWith(',336')).toBe(true)
    expect(pts[5].endsWith(',336')).toBe(true)
    expect(svg).toContain('class="line"')
    expect(wellFormed(svg)).toBe(true)
  })

  it('使用者文字會被跳脫（line 與 area）', () => {
    for (const opt of [line, area]) {
      const svg = buildSvg('<b>&"\'', '<b>&"\'', [{ label: '<b>&"\'', value: 1 }], opt)
      expect(svg).not.toContain('<b>')
      expect(svg).toContain('&lt;')
      expect(svg).toContain('&amp;')
      expect(svg).toContain('&quot;')
      expect(svg).toContain('&apos;')
      expect(wellFormed(svg)).toBe(true)
    }
  })

  it('空數據：無點、無線、無 NaN', () => {
    for (const opt of [line, area]) {
      const svg = buildSvg('t', 'u', [], opt)
      expect(svg).not.toContain('<circle')
      expect(svg).not.toContain('<polyline')
      expect(svg).not.toContain('<polygon')
      expect(svg).not.toContain('NaN')
      expect(svg).toContain('<line')
      expect(wellFormed(svg)).toBe(true)
    }
  })

  it('單列：只有 1 個點，無折線與多邊形，無 NaN 或 Infinity', () => {
    for (const opt of [line, area]) {
      const svg = buildSvg('t', '', [{ label: 'a', value: 5 }], opt)
      expect(circles(svg)).toHaveLength(1)
      expect(svg).not.toContain('<polyline')
      expect(svg).not.toContain('<polygon')
      expect(svg).not.toContain('NaN')
      expect(svg).not.toContain('Infinity')
    }
  })

  it('負值、0、NaN、Infinity 落在基線，不產生 NaN 或 Infinity', () => {
    const svg = buildSvg(
      't',
      '',
      [
        { label: 'a', value: 0 },
        { label: 'b', value: -5 },
        { label: 'c', value: NaN },
        { label: 'd', value: Infinity },
        { label: 'e', value: -Infinity },
        { label: 'f', value: 4 },
      ],
      line,
    )
    const ys = circles(svg).map(p => p.y)
    expect(ys.slice(0, 5)).toEqual([336, 336, 336, 336, 336])
    expect(ys[5]).toBe(88)
    expect(svg).not.toContain('NaN')
    expect(svg).not.toContain('Infinity')
  })

  it('全為 0 時所有點在基線', () => {
    const svg = buildSvg(
      't',
      '',
      [
        { label: 'a', value: 0 },
        { label: 'b', value: 0 },
      ],
      area,
    )
    expect(circles(svg).map(p => p.y)).toEqual([336, 336])
    expect(svg).not.toContain('NaN')
  })

  it('風格：flat 為單色；gradient 折線描邊為漸層而點為單色；outline 白底描邊且面積不填色；空配色用備用色', () => {
    const f = buildSvg('t', '', rows4, line)
    expect(f).toContain('r="4" fill="#111111"')
    const g = buildSvg('t', '', rows4, { colors, style: 'gradient', chartType: 'line' })
    expect(g).toContain('r="4" fill="#111111"')
    expect(g).toContain('stroke="url(#svg-grad-line)"')
    expect(g).toContain('<defs>')
    const o = buildSvg('t', '', rows4, { colors, style: 'outline', chartType: 'area' })
    expect(o).toContain('r="4" fill="#FFFFFF" stroke="#111111"')
    expect(o).not.toContain('class="area"')
    const e = buildSvg('t', '', rows4, { colors: [], style: 'flat', chartType: 'line' })
    expect(e).toContain('fill="#0EA5E9"')
  })

  it('5 列以內所有點與折線頂點都在 viewBox 內', () => {
    const rows = [3, 9, 1, 7, 5].map(v => ({ label: String(v), value: v }))
    const svg = buildSvg('t', '', rows, area)
    for (const p of circles(svg)) {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(640)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(400)
    }
    const all = Array.from(svg.matchAll(/points="([^"]+)"/g)).flatMap(m => m[1].split(' '))
    for (const s of all) {
      const [x, y] = s.split(',').map(Number)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(640)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(400)
    }
  })

  it('分派：bar、hbar、line、area、pie、donut 輸出互不相同，省略等同 bar', () => {
    const base = { colors, style: 'flat' as const }
    const omitted = buildSvg('t', '', rows4, base)
    const bar = buildSvg('t', '', rows4, { ...base, chartType: 'bar' })
    const hbar = buildSvg('t', '', rows4, { ...base, chartType: 'hbar' })
    const l = buildSvg('t', '', rows4, line)
    const a = buildSvg('t', '', rows4, area)
    const p = buildSvg('t', '', rows4, { ...base, chartType: 'pie' })
    const d = buildSvg('t', '', rows4, { ...base, chartType: 'donut' })
    expect(bar).toBe(omitted)
    expect(new Set([bar, hbar, l, a, p, d]).size).toBe(6)
    expect(bar).toContain('class="bar"')
    expect(l).not.toContain('class="bar"')
    expect(p).not.toContain('class="bar"')
  })

  it('不含外部資源', () => {
    const svg = buildSvg('t', 'u', [{ label: 'a', value: 1 }], area)
    expect(svg.split('http://www.w3.org/2000/svg').join('')).not.toContain('http')
    expect(svg).not.toContain('<script')
    expect(svg).not.toContain('foreignObject')
    expect(svg).not.toContain('href')
  })
})
