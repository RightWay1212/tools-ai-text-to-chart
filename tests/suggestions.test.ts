import { describe, expect, it } from 'vitest'
import type { AnalysisResult, Suggestion } from '../src/lib/analysis'
import { selectedSuggestions } from '../src/lib/suggestions'

function sug(id: string): Suggestion {
  return { id, title: 'T ' + id, chartType: 'bar', reason: 'r', data: [] } as unknown as Suggestion
}

function make(): AnalysisResult {
  return {
    segments: [
      { id: 'g1', text: 'a', numbers: [], suggestions: [sug('a1'), sug('a2')] },
      { id: 'g2', text: 'b', numbers: [], suggestions: [sug('b1'), sug('b2')] },
    ],
  }
}

function oldFindFirst(result: AnalysisResult, selected: Set<string>): Suggestion | null {
  for (const seg of result.segments) {
    for (const s of seg.suggestions) {
      if (selected.has(s.id)) return s
    }
  }
  return null
}

describe('selectedSuggestions', () => {
  it('依段落順序而非勾選順序', () => {
    const r = make()
    const out = selectedSuggestions(r, new Set(['b2', 'a1']))
    expect(out.map(s => s.id)).toEqual(['a1', 'b2'])
  })

  it('未選時回傳空陣列', () => {
    expect(selectedSuggestions(make(), new Set())).toEqual([])
  })

  it('跨段落選取', () => {
    const out = selectedSuggestions(make(), new Set(['b1', 'a2']))
    expect(out.map(s => s.id)).toEqual(['a2', 'b1'])
  })

  it('同一段選多個保持段內順序', () => {
    const out = selectedSuggestions(make(), new Set(['a2', 'a1']))
    expect(out.map(s => s.id)).toEqual(['a1', 'a2'])
  })

  it('忽略不存在的 id', () => {
    expect(selectedSuggestions(make(), new Set(['zzz', 'b1'])).map(s => s.id)).toEqual(['b1'])
    expect(selectedSuggestions(make(), new Set(['x', 'y']))).toEqual([])
  })

  it('重複 id 只回傳一次並保留第一次位置', () => {
    const r: AnalysisResult = {
      segments: [
        { id: 'g1', text: 'a', numbers: [], suggestions: [sug('d'), sug('a1')] },
        { id: 'g2', text: 'b', numbers: [], suggestions: [sug('d'), sug('b1')] },
      ],
    }
    const out = selectedSuggestions(r, new Set(['d', 'b1']))
    expect(out.map(s => s.id)).toEqual(['d', 'b1'])
    expect(out[0]).toBe(r.segments[0].suggestions[0])
  })

  it('不修改輸入', () => {
    const r = make()
    const before = JSON.stringify(r)
    const sel = new Set(['b1', 'a1'])
    selectedSuggestions(r, sel)
    expect(JSON.stringify(r)).toBe(before)
    expect([...sel]).toEqual(['b1', 'a1'])
    const frozen = Object.freeze({
      segments: Object.freeze(r.segments.map(s => Object.freeze({ ...s, suggestions: Object.freeze([...s.suggestions]) as Suggestion[] }))) as AnalysisResult['segments'],
    })
    expect(() => selectedSuggestions(frozen, sel)).not.toThrow()
  })

  it('回傳與原建議相同參照', () => {
    const r = make()
    const out = selectedSuggestions(r, new Set(['a2']))
    expect(out[0]).toBe(r.segments[0].suggestions[1])
  })

  it('[0] ?? null 與舊 findFirstSelected 等價', () => {
    const r = make()
    const cases = [new Set(['b2', 'a2']), new Set<string>(), new Set(['nope'])]
    for (const sel of cases) {
      expect(selectedSuggestions(r, sel)[0] ?? null).toBe(oldFindFirst(r, sel))
    }
  })
})
