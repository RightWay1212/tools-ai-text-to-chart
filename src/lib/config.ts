// 伺服器端設定讀取。只能在伺服器端使用（Route Handler 或只在伺服器執行的模組），
// 不得被 'use client' 元件或其引用鏈引用。設定依 docs/config.md。
// 缺值或格式錯誤時用預設值，超出範圍時夾到範圍內，不丟例外。

export type Effort = 'low' | 'medium' | 'high'

export type AppConfig = {
  apiKey: string | undefined
  model: string
  maxOutputTokens: number
  effort: Effort
  maxInputChars: number
  dailyBudgetUsd: number
  rateLimitPerHour: number
  rateLimitPerDay: number
}

const EFFORTS: readonly Effort[] = ['low', 'medium', 'high']

// 速率限制與每日花費上限的時間窗（ROADMAP 7b）。每日以 UTC 計算，與 docs/config.md 一致。
export const HOUR_MS = 60 * 60 * 1000
export const DAY_MS = 24 * HOUR_MS

function parseNumber(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
  integer: boolean
): number {
  if (raw === undefined || raw.trim() === '') return fallback
  const n = Number(raw)
  if (!Number.isFinite(n)) return fallback
  const v = integer ? Math.trunc(n) : n
  return Math.min(max, Math.max(min, v))
}

export function loadConfig(
  env: Record<string, string | undefined> = process.env
): AppConfig {
  const apiKey = env.ANTHROPIC_API_KEY?.trim()
  const model = env.AI_MODEL?.trim()
  const effortRaw = env.AI_EFFORT?.trim().toLowerCase()
  const effort = EFFORTS.find((e) => e === effortRaw) ?? 'low'

  return {
    apiKey: apiKey ? apiKey : undefined,
    model: model ? model : 'claude-opus-5-5',
    maxOutputTokens: parseNumber(env.AI_MAX_OUTPUT_TOKENS, 16000, 1000, 32000, true),
    effort,
    maxInputChars: parseNumber(env.AI_MAX_INPUT_CHARS, 5000, 100, 5000, true),
    dailyBudgetUsd: parseNumber(env.AI_DAILY_BUDGET_USD, 5, 0, 1000, false),
    rateLimitPerHour: parseNumber(env.AI_RATE_LIMIT_PER_HOUR, 10, 1, 1000, true),
    rateLimitPerDay: parseNumber(env.AI_RATE_LIMIT_PER_DAY, 30, 1, 10000, true),
  }
}

export function isRealAnalysisEnabled(config: AppConfig): boolean {
  return Boolean(config.apiKey) && config.dailyBudgetUsd > 0
}
