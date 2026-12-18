import { describe, expect, it } from 'vitest'
import { DAY_MS, HOUR_MS } from '../src/lib/config'
import { checkRate, createRateLimitState } from '../src/lib/rateLimit'

describe('checkRate', () => {
  it('每小時上限內都放行，超過就擋下並告知等待時間', () => {
    const s = createRateLimitState()
    expect(checkRate(s, '1.1.1.1', 0, 2, 10)).toEqual({ ok: true })
    expect(checkRate(s, '1.1.1.1', 1000, 2, 10)).toEqual({ ok: true })
    expect(checkRate(s, '1.1.1.1', 2000, 2, 10)).toEqual({ ok: false, reason: 'hour', retryAfterMs: HOUR_MS - 2000 })
  })

  it('不同 IP 分開計算', () => {
    const s = createRateLimitState()
    checkRate(s, 'a', 0, 1, 10)
    expect(checkRate(s, 'b', 0, 1, 10)).toEqual({ ok: true })
  })

  it('一小時後恢復，但每日上限仍然有效', () => {
    const s = createRateLimitState()
    expect(checkRate(s, 'a', 0, 1, 2).ok).toBe(true)
    expect(checkRate(s, 'a', HOUR_MS, 1, 2).ok).toBe(true)
    expect(checkRate(s, 'a', 2 * HOUR_MS, 1, 2)).toEqual({ ok: false, reason: 'day', retryAfterMs: DAY_MS - 2 * HOUR_MS })
  })

  it('被擋下的請求不計入', () => {
    const s = createRateLimitState()
    checkRate(s, 'a', 0, 1, 10)
    checkRate(s, 'a', 10, 1, 10)
    expect(s.hits.get('a')).toEqual([0])
  })
})
