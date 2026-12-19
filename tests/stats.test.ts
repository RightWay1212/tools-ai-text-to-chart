import { describe, expect, it } from 'vitest'
import { chartStats, formatStat } from '@/lib/stats'

const pts = (values: number[]) => values.map((value, i) => ({ label: `L${i}`, value }))

describe('chartStats', () => {
  it('計算一般資料', () => {
    const s = chartStats(pts([1240, 980, 850, 1120]))
    expect(s).toEqual({ max: 1240, average: 1047.5, maxLabel: 'L0', count: 4 })
  })

  it('空陣列回傳 null', () => {
    expect(chartStats([])).toBeNull()
  })

  it('全部無效回傳 null', () => {
    expect(chartStats(pts([NaN, Infinity, -Infinity]))).toBeNull()
  })

  it('略過無效值', () => {
    const s = chartStats(pts([10, NaN, 30]))
    expect(s?.average).toBe(20)
    expect(s?.count).toBe(2)
  })

  it('最高值並列取最先出現者', () => {
    expect(chartStats(pts([5, 9, 9]))?.maxLabel).toBe('L1')
  })

  it('負值照實計入', () => {
    const s = chartStats(pts([-5, -2, -9]))
    expect(s?.max).toBe(-2)
    expect(s?.maxLabel).toBe('L1')
    expect(s?.average).toBeCloseTo(-5.3333, 3)
  })

  it('平均值不在函式內四捨五入', () => {
    expect(chartStats(pts([1, 2, 2]))?.average).toBeCloseTo(1.6667, 4)
  })

  it('不修改輸入陣列', () => {
    const input = pts([3, NaN, 1])
    const copy = input.map(d => ({ ...d }))
    chartStats(input)
    expect(input).toEqual(copy)
    expect(input.length).toBe(3)
  })
})

describe('formatStat', () => {
  it('千分位與小數', () => {
    expect(formatStat(1047.5)).toBe('1,047.5')
    expect(formatStat(1240)).toBe('1,240')
  })

  it('整數不加小數', () => {
    expect(formatStat(3)).toBe('3')
    expect(formatStat(2.0)).toBe('2')
  })

  it('四捨五入到小數第 2 位', () => {
    expect(formatStat(1.6667)).toBe('1.67')
  })

  it('不顯示 -0', () => {
    expect(formatStat(-0)).toBe('0')
    expect(formatStat(-0.001)).toBe('0')
  })
})
