// 第 3 步（視覺化設定）用的純函式：預設設定、MVP 類型清單與預覽數值正規化。

import { CHART_TYPES, type ChartStyle, type ChartType, type PaletteId } from './catalog'
import type { DataPoint, Suggestion } from './analysis'

export type VisualSettings = {
  chartType: ChartType
  style: ChartStyle
  palette: PaletteId
}

export type PreviewPoint = { label: string; ratio: number }

export function mvpChartTypes(): Array<{ id: ChartType; label: string; mvp: boolean }> {
  return CHART_TYPES.filter(t => t.mvp).map(t => ({ ...t }))
}

export function defaultSettings(suggestion: Suggestion): VisualSettings {
  const isMvp = CHART_TYPES.some(t => t.id === suggestion.chartType && t.mvp)
  return {
    chartType: isMvp ? suggestion.chartType : 'bar',
    style: 'gradient',
    palette: 'aqua-mint',
  }
}

// 將數值正規化到 0..1（僅供示意）。負值或非有限數以 0 計；沒有資料或全為 0 時回傳 null。
export function previewValues(data: ReadonlyArray<DataPoint>, limit = 8): PreviewPoint[] | null {
  const pts = data.slice(0, limit).map(d => ({
    label: d.label,
    value: Number.isFinite(d.value) && d.value > 0 ? d.value : 0,
  }))
  const max = Math.max(0, ...pts.map(p => p.value))
  if (pts.length === 0 || max <= 0) return null
  return pts.map(p => ({ label: p.label, ratio: p.value / max }))
}
