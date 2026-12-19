// 第 4 步實際能畫出的圖表類型，以及相關提示是否顯示。
// 3c（圓餅、環圈）已完成；6b（匯出全部類型）完成後移除 showExportNote。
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

// 匯出目前只輸出長條圖與橫條圖，所以已支援但匯出不同的類型（折線、面積、圓餅、環圈）要提醒。
export function showExportNote(type: ChartType): boolean {
  const kind = resultChartKind(type)
  return kind !== null && kind !== 'bar' && kind !== 'hbar'
}

// 尚未支援的類型以長條圖顯示，並顯示原有說明。
export function showFallbackNote(type: ChartType): boolean {
  return resultChartKind(type) === null
}
