// 第 4 步實際能畫出的圖表類型，以及相關提示是否顯示。
// 3c（圓餅、環圈）與 6b（匯出全部類型）都已完成，匯出提示已移除。
import type { ChartType } from '@/lib/catalog'

export type ResultChartKind = 'bar' | 'hbar' | 'line' | 'area' | 'pie' | 'donut'

export function resultChartKind(type: ChartType): ResultChartKind | null {
  switch (type) {
    case 'bar':
    case 'hbar':
    case 'line':
    case 'area':
    case 'pie':
    case 'donut':
      return type
    default:
      return null
  }
}

// 尚未支援的類型以長條圖顯示，並顯示原有說明。
export function showFallbackNote(type: ChartType): boolean {
  return resultChartKind(type) === null
}
