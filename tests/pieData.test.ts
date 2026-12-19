import { describe, expect, it } from 'vitest'
import { pieData } from '../src/lib/pieData'

describe('pieData', () => {
  it('全部為正值時原樣保留且順序不變', () => {
    const data = [
      { label: 'A', value: 3 },
      { label: 'B', value: 1 },
      { label: 'C', value: 2 },
    ]
    expect(pieData(data)).toEqual({ slices: data, skipped: 0 })
  })
  it('混有 0 與負值時只保留正值並計算略過列數', () => {
    const r = pieData([
      { label: 'A', value: 5 },
      { label: 'B', value: 0 },
      { label: 'C', value: -2 },
      { label: 'D', value: 7 },
    ])
    expect(r.slices.map(s => s.label)).toEqual(['A', 'D'])
    expect(r.skipped).toBe(2)
  })
  it('全部為 0 或負值時 slices 為空', () => {
    const r = pieData([
      { label: 'A', value: 0 },
      { label: 'B', value: -1 },
    ])
    expect(r).toEqual({ slices: [], skipped: 2 })
  })
  it('空陣列回傳空結果', () => {
    expect(pieData([])).toEqual({ slices: [], skipped: 0 })
  })
  it('NaN 與 Infinity 算略過且不丟錯誤', () => {
    const r = pieData([
      { label: 'A', value: Number.NaN },
      { label: 'B', value: Number.POSITIVE_INFINITY },
      { label: 'C', value: Number.NEGATIVE_INFINITY },
      { label: 'D', value: 4 },
    ])
    expect(r.slices).toEqual([{ label: 'D', value: 4 }])
    expect(r.skipped).toBe(3)
  })
  it('單一正值時 slices 長度為 1', () => {
    expect(pieData([{ label: 'A', value: 1 }]).slices).toHaveLength(1)
  })
  it('不修改輸入陣列', () => {
    const data = [
      { label: 'A', value: 0 },
      { label: 'B', value: 2 },
    ]
    const copy = JSON.parse(JSON.stringify(data))
    pieData(data)
    expect(data).toEqual(copy)
  })
  it('標籤含 <script> 時原樣保留', () => {
    const label = '<script>alert(1)</script>'
    expect(pieData([{ label, value: 1 }]).slices[0].label).toBe(label)
  })
})
