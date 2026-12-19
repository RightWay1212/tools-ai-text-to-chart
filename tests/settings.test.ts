import { describe, expect, it } from 'vitest'
import { CHART_TYPES, type ChartType } from '@/lib/catalog'
import type { Suggestion } from '@/lib/analysis'
import { defaultSettings, mvpChartTypes, previewValues } from '@/lib/settings'

function sug(chartType: ChartType): Suggestion {
  return { id: 's1', title: '測試', chartType, reason: '測試', data: [{ label: 'A', value: 1 }] }
}

describe('defaultSettings', () => {
  it.each(['bar', 'hbar', 'line', 'area', 'pie', 'donut'] as const)('MVP 類型 %s 原樣帶入', t => {
    expect(defaultSettings(sug(t))).toEqual({ chartType: t, style: 'gradient', palette: 'aqua-mint' })
  })

  it.each(['radar', 'scatter', 'stacked', 'funnel'] as const)('非 MVP 類型 %s 退回 bar', t => {
    expect(defaultSettings(sug(t)).chartType).toBe('bar')
  })
})

describe('mvpChartTypes', () => {
  it('只含六種 MVP 類型，順序同 CHART_TYPES', () => {
    const list = mvpChartTypes()
    expect(list).toHaveLength(6)
    expect(list.map(t => t.id)).toEqual(['bar', 'hbar', 'line', 'area', 'pie', 'donut'])
    expect(list.map(t => t.id)).toEqual(CHART_TYPES.filter(t => t.mvp).map(t => t.id))
  })
})

describe('previewValues', () => {
  it('正規化到 0..1，最大值為 1', () => {
    const r = previewValues([
      { label: 'A', value: 50 },
      { label: 'B', value: 100 },
    ])
    expect(r).toEqual([
      { label: 'A', ratio: 0.5 },
      { label: 'B', ratio: 1 },
    ])
  })

  it('空陣列回傳 null', () => {
    expect(previewValues([])).toBeNull()
  })

  it('全為 0、負值或非有限數時回傳 null', () => {
    expect(previewValues([{ label: 'A', value: 0 }])).toBeNull()
    expect(previewValues([{ label: 'A', value: -5 }, { label: 'B', value: Number.NaN }])).toBeNull()
  })

  it('負值以 0 計，不產生 NaN', () => {
    const r = previewValues([
      { label: 'A', value: -5 },
      { label: 'B', value: 10 },
    ])
    expect(r).toEqual([
      { label: 'A', ratio: 0 },
      { label: 'B', ratio: 1 },
    ])
  })

  it('最多取前 8 筆', () => {
    const data = Array.from({ length: 12 }, (_, i) => ({ label: String(i), value: i + 1 }))
    expect(previewValues(data)).toHaveLength(8)
  })
})
