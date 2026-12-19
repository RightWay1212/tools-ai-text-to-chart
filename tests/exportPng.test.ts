import { describe, expect, it } from 'vitest'
import { pngErrorMessage, pngSize, type PngErrorCode } from '../src/lib/exportPng'

const CODES: PngErrorCode[] = [
  'empty',
  'no-canvas',
  'no-to-blob',
  'no-url',
  'image-load',
  'blob-null',
  'unknown',
]

describe('pngSize', () => {
  it('預設 2 倍', () => {
    expect(pngSize(640, 400)).toEqual({ width: 1280, height: 800 })
  })

  it('倍率 1', () => {
    expect(pngSize(640, 400, 1)).toEqual({ width: 640, height: 400 })
  })

  it('超過上限時等比縮小', () => {
    const s = pngSize(3000, 1000, 2, 4096)
    expect(s.width).toBe(4096)
    expect(s.height).toBe(1365)
  })

  it('無效輸入退回預設', () => {
    expect(pngSize(NaN, -5)).toEqual({ width: 1280, height: 800 })
    expect(pngSize(640, 400, 0)).toEqual({ width: 1280, height: 800 })
    expect(pngSize(Infinity, 400)).toEqual({ width: 1280, height: 800 })
  })

  it('結果至少 1×1 且為整數', () => {
    const s = pngSize(0.1, 0.1, 0.1)
    expect(s.width).toBeGreaterThanOrEqual(1)
    expect(s.height).toBeGreaterThanOrEqual(1)
    const t = pngSize(1, 100000, 1, 4096)
    expect(t.width).toBeGreaterThanOrEqual(1)
    expect(Number.isInteger(t.height)).toBe(true)
  })
})

describe('pngErrorMessage', () => {
  it('每個錯誤碼有非空且互不相同的訊息', () => {
    const msgs = CODES.map(c => pngErrorMessage(c))
    for (const m of msgs) expect(m).not.toBe('')
    expect(new Set(msgs).size).toBe(CODES.length)
  })

  it('前綴統一，no-url 除外', () => {
    for (const c of CODES) {
      const m = pngErrorMessage(c)
      if (c === 'no-url') expect(m).toBe('瀏覽器不支援下載')
      else expect(m.startsWith('PNG 匯出失敗：')).toBe(true)
    }
  })

  it('unknown 附上 detail', () => {
    expect(pngErrorMessage('unknown', 'boom')).toContain('boom')
  })
})
