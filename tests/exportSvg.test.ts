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
    const o = buildSvg('t', '', rows, { colors, style: 'outline' })
    expect(o).toContain('fill="none"')
    expect(o).toContain('stroke="#111111"')
    const g = buildSvg('t', '', rows, { colors, style: 'gradient' })
    expect(g).toContain('fill="#111111"')
    expect(g).not.toContain('<defs')
    expect(g).not.toContain('url(')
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
