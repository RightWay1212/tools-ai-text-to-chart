// 圓餅與環圈只畫得出正值：過濾出可畫成扇形的數據點，並回報被略過的列數。
// 負值、0、NaN、Infinity 都算略過。不修改輸入，不丟錯誤。
export type PieDatum = { label: string; value: number }

export function pieData(data: ReadonlyArray<PieDatum>): { slices: PieDatum[]; skipped: number } {
  const slices = data.filter(d => Number.isFinite(d.value) && d.value > 0)
  return { slices, skipped: data.length - slices.length }
}
