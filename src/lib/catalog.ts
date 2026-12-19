// 圖表類型、風格與配色的名稱，取自 docs/design/prototype.html。
// mvp 為 true 的類型屬於 ROADMAP 第 2 項，其餘留給「進階圖表」。

export type ChartType =
  | 'bar' | 'hbar' | 'line' | 'area' | 'pie' | 'donut'
  | 'radar' | 'scatter' | 'stacked' | 'funnel'

export const CHART_TYPES: ReadonlyArray<{ id: ChartType; label: string; mvp: boolean }> = [
  { id: 'bar', label: '長條圖', mvp: true },
  { id: 'hbar', label: '橫條圖', mvp: true },
  { id: 'line', label: '折線圖', mvp: true },
  { id: 'area', label: '面積圖', mvp: true },
  { id: 'pie', label: '圓餅圖', mvp: true },
  { id: 'donut', label: '環圈圖', mvp: true },
  { id: 'radar', label: '雷達圖', mvp: false },
  { id: 'scatter', label: '散佈圖', mvp: false },
  { id: 'stacked', label: '堆疊長條圖', mvp: false },
  { id: 'funnel', label: '漏斗圖', mvp: false },
]

export type ChartStyle = 'gradient' | 'flat' | 'outline'

export const CHART_STYLES: ReadonlyArray<{ id: ChartStyle; label: string }> = [
  { id: 'gradient', label: '水藍漸層' },
  { id: 'flat', label: '俐落色塊' },
  { id: 'outline', label: '極簡線框' },
]

export type PaletteId = 'aqua-mint' | 'sky-blue' | 'fresh-mint' | 'deep-ocean'

export const PALETTES: ReadonlyArray<{ id: PaletteId; label: string; colors: readonly [string, string, string, string] }> = [
  { id: 'aqua-mint', label: '水藍薄荷', colors: ['#38BDF8', '#34D399', '#0284C7', '#059669'] },
  { id: 'sky-blue', label: '晴空純藍', colors: ['#38BDF8', '#0284C7', '#7DD3FC', '#0369A1'] },
  { id: 'fresh-mint', label: '清新薄荷', colors: ['#34D399', '#059669', '#6EE7B7', '#10B981'] },
  { id: 'deep-ocean', label: '深海青藍', colors: ['#0369A1', '#0284C7', '#38BDF8', '#0EA5E9'] },
]

export const STEPS = ['文字輸入', 'AI 建議', '視覺化設定', '成果與編輯'] as const

export function chartLabel(id: ChartType): string {
  const found = CHART_TYPES.find(t => t.id === id)
  if (!found) throw new Error(`Unknown chart type: ${id}`)
  return found.label
}
