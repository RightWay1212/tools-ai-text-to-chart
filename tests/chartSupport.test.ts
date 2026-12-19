import { describe, expect, it } from 'vitest'
import { CHART_TYPES } from '../src/lib/catalog'
import { resultChartKind, showExportNote, showFallbackNote } from '../src/lib/chartSupport'

const SUPPORTED = ['bar', 'hbar', 'line', 'area', 'pie', 'donut'] as const
const UNSUPPORTED = ['radar', 'scatter', 'stacked', 'funnel'] as const

describe('resultChartKind', () => {
  it('已支援的類型回傳同名字串', () => {
    for (const t of SUPPORTED) expect(resultChartKind(t)).toBe(t)
  })
  it('尚未支援的類型回傳 null', () => {
    for (const t of UNSUPPORTED) expect(resultChartKind(t)).toBeNull()
  })
  it('遍歷所有類型只會得到六種之一或 null', () => {
    for (const { id } of CHART_TYPES) {
      const k = resultChartKind(id)
      expect(k === null || (SUPPORTED as readonly string[]).includes(k)).toBe(true)
    }
  })
})

describe('showFallbackNote', () => {
  it('已支援類型為 false', () => {
    for (const t of SUPPORTED) expect(showFallbackNote(t)).toBe(false)
  })
  it('尚未支援類型為 true', () => {
    for (const t of UNSUPPORTED) expect(showFallbackNote(t)).toBe(true)
  })
})

describe('showExportNote', () => {
  it('長條圖與橫條圖為 false', () => {
    expect(showExportNote('bar')).toBe(false)
    expect(showExportNote('hbar')).toBe(false)
  })
  it('折線、面積、圓餅、環圈為 true', () => {
    for (const t of ['line', 'area', 'pie', 'donut'] as const) {
      expect(showExportNote(t)).toBe(true)
    }
  })
  it('尚未支援類型為 false', () => {
    for (const t of UNSUPPORTED) expect(showExportNote(t)).toBe(false)
  })
  it('兩種提示不會同時顯示', () => {
    for (const { id } of CHART_TYPES) {
      expect(showFallbackNote(id) && showExportNote(id)).toBe(false)
    }
  })
})
