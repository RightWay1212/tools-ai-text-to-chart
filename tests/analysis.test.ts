import { describe, expect, it } from 'vitest'
import { CHART_TYPES } from '@/lib/catalog'
import { analyzeText, validateAnalysisResult } from '@/lib/analysis'

async function demo() {
  return structuredClone(await analyzeText('x'))
}

function errorsOf(input: unknown): string[] {
  const r = validateAnalysisResult(input)
  if (r.ok) throw new Error('expected rejection')
  return r.errors
}

describe('analyzeText', () => {
  it('returns a result that passes validation', async () => {
    const r = await analyzeText('任意文字')
    expect(validateAnalysisResult(r).ok).toBe(true)
  })

  it('returns identical results regardless of input', async () => {
    expect(await analyzeText('')).toEqual(await analyzeText('任意文字'))
  })

  it('has three segments with the prototype suggestions', async () => {
    const r = await analyzeText('')
    expect(r.segments).toHaveLength(3)
    expect(r.segments.map(s => s.numbers.length)).toEqual([4, 4, 4])
    expect(r.segments.map(s => s.suggestions.map(x => x.chartType))).toEqual([
      ['bar', 'pie', 'hbar'],
      ['hbar', 'radar'],
      ['line', 'area'],
    ])
  })

  it('sets units per segment: 人, %, 次', async () => {
    const r = await analyzeText('')
    expect(r.segments.map(s => s.suggestions.map(x => x.unit))).toEqual([
      ['人', '人', '人'],
      ['%', '%'],
      ['次', '次'],
    ])
  })
})

describe('validateAnalysisResult', () => {
  it('rejects non-object input without throwing', () => {
    for (const v of [null, 'text', [], 42, undefined]) {
      expect(validateAnalysisResult(v).ok).toBe(false)
    }
  })

  it('rejects missing or empty segments', async () => {
    expect(errorsOf({}).join()).toContain('segments')
    expect(errorsOf({ segments: [] }).join()).toContain('segments')
  })

  it('rejects missing suggestion fields with a path', async () => {
    for (const field of ['title', 'reason', 'data']) {
      const r = await demo()
      delete (r.segments[1].suggestions[0] as unknown as Record<string, unknown>)[field]
      expect(errorsOf(r).join()).toContain('segments[1].suggestions[0].' + field)
    }
  })

  it('rejects unknown chartType', async () => {
    const r = await demo()
    ;(r.segments[1].suggestions[0] as unknown as Record<string, unknown>).chartType = 'sparkline'
    expect(errorsOf(r).join()).toContain('segments[1].suggestions[0].chartType')
  })

  it('accepts all 10 chart types', async () => {
    for (const t of CHART_TYPES) {
      const r = await demo()
      r.segments[0].suggestions[0].chartType = t.id
      expect(validateAnalysisResult(r).ok).toBe(true)
    }
  })

  it('rejects non-finite or non-number values', async () => {
    for (const bad of ['100', NaN, Infinity, null]) {
      const r = await demo()
      ;(r.segments[0].suggestions[0].data[0] as unknown as Record<string, unknown>).value = bad
      expect(errorsOf(r).join()).toContain('data[0].value')
    }
  })

  it('rejects empty data, blank strings and empty arrays', async () => {
    const a = await demo()
    a.segments[0].suggestions[0].data = []
    expect(validateAnalysisResult(a).ok).toBe(false)
    const b = await demo()
    b.segments[0].suggestions[0].title = '   '
    expect(validateAnalysisResult(b).ok).toBe(false)
    const c = await demo()
    c.segments[0].numbers = []
    expect(validateAnalysisResult(c).ok).toBe(false)
    const d = await demo()
    d.segments[0].suggestions = []
    expect(validateAnalysisResult(d).ok).toBe(false)
  })

  it('rejects duplicate segment ids and suggestion ids', async () => {
    const a = await demo()
    a.segments[1].id = a.segments[0].id
    expect(validateAnalysisResult(a).ok).toBe(false)
    const b = await demo()
    b.segments[2].suggestions[0].id = b.segments[0].suggestions[0].id
    expect(validateAnalysisResult(b).ok).toBe(false)
  })

  it('rejects bad marker ranges', async () => {
    const base = { id: 's', text: 'abcdef', suggestions: [{ id: 'x', title: 't', chartType: 'bar', reason: 'r', data: [{ label: 'a', value: 1 }] }] }
    const ok = { segments: [{ ...base, numbers: [{ text: 'abc', start: 0, end: 3 }] }] }
    expect(validateAnalysisResult(ok).ok).toBe(true)
    const cases = [
      [{ text: 'abc', start: 4, end: 9 }], // 超出文字
      [{ text: 'abc', start: 3, end: 3 }], // end <= start
      [{ text: 'abc', start: 0, end: 3 }, { text: 'cde', start: 2, end: 5 }], // 重疊
      [{ text: 'xyz', start: 0, end: 3 }], // 與文字不符
      [{ text: 'abc', start: -1, end: 2 }], // 負數
      [{ text: 'a', start: 0.5, end: 1 }], // 非整數
    ]
    for (const numbers of cases) {
      expect(validateAnalysisResult({ segments: [{ ...base, numbers }] }).ok).toBe(false)
    }
  })
})

describe('validateAnalysisResult unit', () => {
  const path = 'segments[0].suggestions[0].unit'
  const setUnit = (r: Awaited<ReturnType<typeof demo>>, v: unknown) => {
    ;(r.segments[0].suggestions[0] as unknown as Record<string, unknown>).unit = v
  }

  it('accepts omitted unit', async () => {
    const r = await demo()
    delete (r.segments[0].suggestions[0] as unknown as Record<string, unknown>).unit
    expect(validateAnalysisResult(r).ok).toBe(true)
  })

  it('accepts a string unit and an empty unit', async () => {
    for (const u of ['%', '']) {
      const r = await demo()
      setUnit(r, u)
      expect(validateAnalysisResult(r).ok).toBe(true)
    }
  })

  it('rejects non-string units with the field path', async () => {
    for (const bad of [5, null, {}]) {
      const r = await demo()
      setUnit(r, bad)
      expect(errorsOf(r).join()).toContain(path)
    }
  })

  it('rejects units longer than 10 chars', async () => {
    const r = await demo()
    setUnit(r, 'a'.repeat(11))
    const msg = errorsOf(r).join()
    expect(msg).toContain('.unit')
    expect(msg).toContain('不可超過 10 個字')
  })

  it('counts units by code point', async () => {
    const r = await demo()
    setUnit(r, '😀'.repeat(10))
    expect(validateAnalysisResult(r).ok).toBe(true)
  })

  it('reports unit errors together with other errors', async () => {
    const r = await demo()
    setUnit(r, 5)
    r.segments[0].suggestions[0].title = ' '
    const msg = errorsOf(r).join()
    expect(msg).toContain(path)
    expect(msg).toContain('segments[0].suggestions[0].title')
  })
})
