// 第 4 步（成果）用的純函式：統計與顯示格式。

import type { DataPoint } from './analysis'

export type ChartStats = { max: number; average: number; maxLabel: string; count: number }

// 只計入有限數；空或全部無效時回傳 null。最高值並列時取最先出現者。
export function chartStats(data: ReadonlyArray<DataPoint>): ChartStats | null {
  let count = 0
  let sum = 0
  let max = -Infinity
  let maxLabel = ''
  for (const d of data) {
    if (!Number.isFinite(d.value)) continue
    count += 1
    sum += d.value
    if (d.value > max) {
      max = d.value
      maxLabel = d.label
    }
  }
  if (count === 0) return null
  return { max, average: sum / count, maxLabel, count }
}

// 四捨五入到小數第 2 位、去掉多餘的 0、千分位固定 en-US，不顯示 -0。
export function formatStat(n: number): string {
  if (!Number.isFinite(n)) return String(n)
  const rounded = Math.round(n * 100) / 100
  const safe = rounded === 0 ? 0 : rounded
  return safe.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 0 })
}
