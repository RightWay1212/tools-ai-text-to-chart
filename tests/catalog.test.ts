import { describe, expect, it } from 'vitest'
import { CHART_STYLES, CHART_TYPES, PALETTES, STEPS, chartLabel } from '@/lib/catalog'

describe('catalog', () => {
  it('ids are unique', () => {
    for (const list of [CHART_TYPES, CHART_STYLES, PALETTES]) {
      const ids = list.map(item => item.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('MVP covers the six chart types the prototype renders', () => {
    expect(CHART_TYPES.filter(t => t.mvp).map(t => t.id)).toEqual(['bar', 'hbar', 'line', 'area', 'pie', 'donut'])
  })

  it('palettes use four hex colors', () => {
    for (const p of PALETTES) {
      expect(p.colors).toHaveLength(4)
      for (const c of p.colors) expect(c).toMatch(/^#[0-9A-F]{6}$/)
    }
  })

  it('has four steps and labels charts', () => {
    expect(STEPS).toHaveLength(4)
    expect(chartLabel('donut')).toBe('環圈圖')
    expect(() => chartLabel('nope' as never)).toThrow()
  })
})
