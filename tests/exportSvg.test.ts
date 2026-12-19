import { describe, expect, it } from 'vitest'
import { buildSvg } from '../src/lib/exportSvg'

const NS = 'http://www.w3.org/2000/svg'
const colors = ['#111111', '#222222']
const flat = { colors, style: 'flat' as const }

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

describe('buildSvg', () => {
  it('正常輸出含標題、單位、標籤與數值', () => {
    const svg = buildSvg(
      '月營收',
      '萬元',
      [
        { label: '一月', value: 10 },
        { label: '二月', value: 20 },
        { label: '三月', value: 30 },
      ],
      flat,
    )
    expect(svg.startsWith('<svg xmlns="' + NS + '"')).toBe(true)
    expect(svg).toContain('role="img"')
    expect(svg).toContain('月營收')
    for (const s of ['一月', '二月', '三月', '10萬元', '20萬元', '30萬元']) {
      expect(svg).toContain(s)
    }
    expect(wellFormed(svg)).toBe(true)
  })

  it('使用者文字會被跳脫', () => {
    const svg = buildSvg('<script>alert(1)</script>', '"%\'', [{ label: 'A&B', value: 1 }], flat)
    expect(svg).not.toContain('<script')
    expect(svg).toContain('&lt;script&gt;')
    expect(svg).toContain('&amp;')
    expect(svg).toContain('&quot;')
    expect(svg).toContain('&apos;')
    expect(wellFormed(svg)).toBe(true)
  })

  it('空數據列仍為合法 SVG 且無長條', () => {
    const svg = buildSvg('t', '', [], flat)
    expect(wellFormed(svg)).toBe(true)
    expect(svg).not.toContain('class="bar"')
    expect(svg).not.toContain('NaN')
  })

  it('全為 0、負值、非有限數字不產生 NaN 或 Infinity', () => {
    const sets = [
      [
        { label: 'a', value: 0 },
        { label: 'b', value: 0 },
      ],
      [
        { label: 'a', value: -5 },
        { label: 'b', value: 3 },
      ],
      [
        { label: 'a', value: NaN },
        { label: 'b', value: Infinity },
        { label: 'c', value: -Infinity },
      ],
    ]
    for (const rows of sets) {
      const svg = buildSvg('t', '', rows, flat)
      expect(svg).not.toContain('NaN')
      expect(svg).not.toContain('Infinity')
      expect(wellFormed(svg)).toBe(true)
    }
  })

  it('風格：flat、outline、gradient', () => {
    const rows = [{ label: 'a', value: 1 }]
    const f = buildSvg('t', '', rows, flat)
    expect(f).toContain('fill="#111111"')
    expect(f).not.toContain('fill="none"')
    expect(f).not.toContain('<defs')
    const o = buildSvg('t', '', rows, { colors, style: 'outline' })
    expect(o).toContain('fill="none"')
    expect(o).toContain('stroke="#111111"')
    expect(o).not.toContain('<defs')
    // 長條圖漸層：每列一個 linearGradient，rect 以 url(#id) 填色（由上到下）
    const g = buildSvg('t', '', rows, { colors, style: 'gradient' })
    expect(g).toContain('<defs>')
    expect(g).toContain('<linearGradient id="svg-grad-0" x1="0" y1="0" x2="0" y2="1">')
    expect(g).toContain('stop-color="#111111"')
    expect(g).toContain('<rect class="bar"')
    expect(g).toContain('fill="url(#svg-grad-0)"')
    expect(wellFormed(g)).toBe(true)
  })

  it('配色循環', () => {
    const rows = [1, 2, 3, 4, 5].map(v => ({ label: String(v), value: v }))
    const svg = buildSvg('t', '', rows, flat)
    const fills = Array.from(svg.matchAll(/<rect class="bar"[^>]*fill="([^"]+)"/g)).map(m => m[1])
    expect(fills).toEqual(['#111111', '#222222', '#111111', '#222222', '#111111'])
  })

  it('長標籤截斷且不截壞代理對', () => {
    const a = buildSvg('t', '', [{ label: '一二三四五六七八九十', value: 1 }], flat)
    expect(a).toContain('一二三四五六七八…')
    const b = buildSvg('t', '', [{ label: '😀'.repeat(12), value: 1 }], flat)
    expect(b).toContain('😀'.repeat(8) + '…')
    const ok = Array.from(b).every(ch => {
      const c = ch.codePointAt(0) ?? 0
      return c < 0xd800 || c > 0xdfff
    })
    expect(ok).toBe(true)
  })

  it('不含外部資源', () => {
    const svg = buildSvg('t', 'u', [{ label: 'a', value: 1 }], flat)
    expect(svg.split(NS).join('')).not.toContain('http')
    expect(svg).not.toContain('<script')
    expect(svg).not.toContain('foreignObject')
    expect(svg).not.toContain('href')
  })
})

describe('buildSvg 長條圖回歸（搬移共用函式後輸出不變）', () => {
  const rows = [
    { label: 'a', value: 10 },
    { label: 'b', value: 20 },
  ]
  it('固定輸入的關鍵片段與變更前一致', () => {
    const svg = buildSvg('t', '', rows, flat)
    expect(svg).toContain('viewBox="0 0 640 400"')
    expect(svg).toContain('<line x1="48" y1="336" x2="616" y2="336" stroke="#BAE6FD" stroke-width="1"/>')
    expect(svg).toContain(
      '<rect class="bar" x="104.8" y="212" width="170.4" height="124" rx="4" fill="#111111"/>',
    )
    expect(svg).toContain(
      '<rect class="bar" x="388.8" y="88" width="170.4" height="248" rx="4" fill="#222222"/>',
    )
    expect(svg).toContain('<text x="190" y="206" font-size="12" text-anchor="middle"')
    expect(svg).toContain('<text x="474" y="82" font-size="12" text-anchor="middle"')
    expect(svg).toContain(
      '<text x="190" y="356" font-size="12" text-anchor="middle" fill="#334155">a</text>',
    )
  })
  it('chartType 省略與 bar 輸出相同；hbar 不同', () => {
    const a = buildSvg('t', '', rows, flat)
    const b = buildSvg('t', '', rows, { ...flat, chartType: 'bar' })
    const h = buildSvg('t', '', rows, { ...flat, chartType: 'hbar' })
    expect(b).toBe(a)
    expect(h).not.toBe(a)
  })
  it('圓餅與環圈輸出圓餅類；折線與面積不同；五種輸出互不相同', () => {
    const a = buildSvg('t', '', rows, flat)
    const p = buildSvg('t', '', rows, { ...flat, chartType: 'pie' })
    const d = buildSvg('t', '', rows, { ...flat, chartType: 'donut' })
    expect(p).toContain('class="slice"')
    expect(p).not.toContain('class="bar"')
    expect(d).toContain('class="slice"')
    expect(p).not.toBe(a)
    expect(d).not.toBe(p)
    expect(buildSvg('t', '', rows, { ...flat, chartType: 'line' })).not.toBe(a)
    expect(buildSvg('t', '', rows, { ...flat, chartType: 'area' })).not.toBe(a)
  })
})

describe('buildSvg 橫條圖（hbar）', () => {
  const hb = { ...flat, chartType: 'hbar' as const }
  const bars = (svg: string) =>
    Array.from(
      svg.matchAll(/<rect class="bar" x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g),
    ).map(m => ({ x: Number(m[1]), y: Number(m[2]), w: Number(m[3]), h: Number(m[4]) }))

  it('內容：3 個條、x 相同、y 遞增、最大值最寬，含標題、單位、標籤與數值', () => {
    const svg = buildSvg(
      '月營收',
      '萬元',
      [
        { label: '一月', value: 10 },
        { label: '二月', value: 20 },
        { label: '三月', value: 30 },
      ],
      hb,
    )
    const b = bars(svg)
    expect(b).toHaveLength(3)
    expect(new Set(b.map(r => r.x)).size).toBe(1)
    expect(b[0].y).toBeLessThan(b[1].y)
    expect(b[1].y).toBeLessThan(b[2].y)
    expect(b[2].w).toBeGreaterThan(b[1].w)
    expect(b[1].w).toBeGreaterThan(b[0].w)
    expect(svg).toContain('月營收')
    for (const s of ['一月', '二月', '三月', '10萬元', '20萬元', '30萬元']) {
      expect(svg).toContain(s)
    }
    expect(svg).toContain('text-anchor="end"')
    expect(wellFormed(svg)).toBe(true)
  })

  it('使用者文字會被跳脫', () => {
    const svg = buildSvg('<b>&"\'', '<b>&"\'', [{ label: '<b>&"\'', value: 1 }], hb)
    expect(svg).not.toContain('<b>')
    expect(svg).toContain('&lt;')
    expect(svg).toContain('&amp;')
    expect(svg).toContain('&quot;')
    expect(svg).toContain('&apos;')
    expect(wellFormed(svg)).toBe(true)
  })

  it('空數據：無條、無 NaN、仍為合法 SVG', () => {
    const svg = buildSvg('t', 'u', [], hb)
    expect(svg).not.toContain('class="bar"')
    expect(svg).not.toContain('NaN')
    expect(svg).toContain('<line')
    expect(wellFormed(svg)).toBe(true)
  })

  it('單列：1 個條且寬度為正', () => {
    const svg = buildSvg('t', '', [{ label: 'a', value: 5 }], hb)
    const b = bars(svg)
    expect(b).toHaveLength(1)
    expect(b[0].w).toBeGreaterThan(0)
    expect(b[0].h).toBeGreaterThan(0)
    expect(svg).not.toContain('NaN')
  })

  it('長標籤截斷為 8 字加省略號', () => {
    const svg = buildSvg('t', '', [{ label: '一二三四五六七八九十', value: 1 }], hb)
    expect(svg).toContain('一二三四五六七八…')
    expect(svg).not.toContain('九十')
  })

  it('負值、0、NaN、Infinity 的條寬度為 0，且不產生 NaN 或 Infinity', () => {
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
      hb,
    )
    const w = bars(svg).map(r => r.w)
    expect(w.slice(0, 5)).toEqual([0, 0, 0, 0, 0])
    expect(w[5]).toBeGreaterThan(0)
    expect(svg).not.toContain('NaN')
    expect(svg).not.toContain('Infinity')
  })

  it('全為 0 時所有條寬度為 0', () => {
    const svg = buildSvg(
      't',
      '',
      [
        { label: 'a', value: 0 },
        { label: 'b', value: 0 },
      ],
      hb,
    )
    expect(bars(svg).map(r => r.w)).toEqual([0, 0])
    expect(svg).not.toContain('NaN')
  })

  it('風格：outline 為空心，flat 為單色，gradient 為漸層，空配色用備用色', () => {
    const rows = [{ label: 'a', value: 1 }]
    const o = buildSvg('t', '', rows, { colors, style: 'outline', chartType: 'hbar' })
    expect(o).toContain('fill="none"')
    expect(o).toContain('stroke="#111111"')
    const f = buildSvg('t', '', rows, hb)
    expect(f).toContain('<rect class="bar"')
    expect(f).toContain('fill="#111111"')
    expect(f).not.toContain('fill="none"')
    expect(f).not.toContain('url(')
    // 橫條圖漸層：由左到右
    const g = buildSvg('t', '', rows, { colors, style: 'gradient', chartType: 'hbar' })
    expect(g).toContain('<linearGradient id="svg-grad-0" x1="0" y1="0" x2="1" y2="0">')
    expect(g).toContain('stop-color="#111111"')
    expect(g).toContain('fill="url(#svg-grad-0)"')
    expect(wellFormed(g)).toBe(true)
    const e = buildSvg('t', '', rows, { colors: [], style: 'flat', chartType: 'hbar' })
    expect(e).toContain('fill="#0EA5E9"')
  })

  it('配色循環', () => {
    const rows = [1, 2, 3].map(v => ({ label: String(v), value: v }))
    const svg = buildSvg('t', '', rows, hb)
    const fills = Array.from(svg.matchAll(/<rect class="bar"[^>]*fill="([^"]+)"/g)).map(m => m[1])
    expect(fills).toEqual(['#111111', '#222222', '#111111'])
  })

  it('條與數值文字不超出畫布寬度', () => {
    const rows = [
      { label: 'a', value: 100 },
      { label: 'b', value: 50 },
    ]
    const svg = buildSvg('t', '萬元', rows, hb)
    const texts = Array.from(
      svg.matchAll(/<text class="value" x="([^"]+)"[^>]*>([^<]*)<\/text>/g),
    )
    expect(texts).toHaveLength(2)
    for (const m of texts) {
      expect(Number(m[1]) + Array.from(m[2]).length * 12).toBeLessThanOrEqual(640)
    }
    for (const b of bars(svg)) expect(b.x + b.w).toBeLessThanOrEqual(640)
  })

  it('不含外部資源', () => {
    const svg = buildSvg('t', 'u', [{ label: 'a', value: 1 }], hb)
    expect(svg.split(NS).join('')).not.toContain('http')
    expect(svg).not.toContain('<script')
    expect(svg).not.toContain('foreignObject')
    expect(svg).not.toContain('href')
  })
})
