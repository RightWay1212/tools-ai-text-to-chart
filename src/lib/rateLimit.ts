// 每個 IP 的速率限制（ROADMAP 7b）。純函式加記憶體儲存：伺服器重啟就歸零，多個實例之間不共用。
// 進行中：每日花費上限與 API 的串接還沒做。

import { DAY_MS, HOUR_MS } from './config'

export type RateLimitState = { hits: Map<string, number[]> }

export type RateDecision =
  | { ok: true }
  | { ok: false; reason: 'hour' | 'day'; retryAfterMs: number }

export function createRateLimitState(): RateLimitState {
  return { hits: new Map() }
}

/** 檢查並記錄一次請求。超過上限時不記錄，回傳要等多久。now 由呼叫端傳入，方便測試。 */
export function checkRate(
  state: RateLimitState,
  ip: string,
  now: number,
  perHour: number,
  perDay: number,
): RateDecision {
  // 時間依序加入，所以陣列一直是由舊到新。
  const today = (state.hits.get(ip) ?? []).filter(t => now - t < DAY_MS)
  const lastHour = today.filter(t => now - t < HOUR_MS)
  if (today.length >= perDay) {
    return { ok: false, reason: 'day', retryAfterMs: today[today.length - perDay] + DAY_MS - now }
  }
  if (lastHour.length >= perHour) {
    return { ok: false, reason: 'hour', retryAfterMs: lastHour[lastHour.length - perHour] + HOUR_MS - now }
  }
  today.push(now)
  state.hits.set(ip, today)
  return { ok: true }
}
