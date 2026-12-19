import { describe, expect, it } from 'vitest'
import { loadConfig, isRealAnalysisEnabled } from '../src/lib/config'

describe('loadConfig', () => {
  it('全部未設定時回傳預設值', () => {
    expect(loadConfig({})).toEqual({
      apiKey: undefined,
      model: 'claude-opus-5-5',
      maxOutputTokens: 16000,
      effort: 'low',
      maxInputChars: 5000,
      dailyBudgetUsd: 5,
      rateLimitPerHour: 10,
      rateLimitPerDay: 30,
      timeoutMs: 60000,
    })
  })

  it('數值欄位夾限到範圍內', () => {
    const t = (k: string, v: string) => loadConfig({ [k]: v })
    expect(t('AI_MAX_OUTPUT_TOKENS', '500').maxOutputTokens).toBe(1000)
    expect(t('AI_MAX_OUTPUT_TOKENS', '99999').maxOutputTokens).toBe(32000)
    expect(t('AI_MAX_OUTPUT_TOKENS', '1000').maxOutputTokens).toBe(1000)
    expect(t('AI_MAX_OUTPUT_TOKENS', '32000').maxOutputTokens).toBe(32000)
    expect(t('AI_MAX_INPUT_CHARS', '50').maxInputChars).toBe(100)
    expect(t('AI_MAX_INPUT_CHARS', '9999').maxInputChars).toBe(5000)
    expect(t('AI_DAILY_BUDGET_USD', '-1').dailyBudgetUsd).toBe(0)
    expect(t('AI_DAILY_BUDGET_USD', '5000').dailyBudgetUsd).toBe(1000)
    expect(t('AI_DAILY_BUDGET_USD', '2.5').dailyBudgetUsd).toBe(2.5)
    expect(t('AI_RATE_LIMIT_PER_HOUR', '0').rateLimitPerHour).toBe(1)
    expect(t('AI_RATE_LIMIT_PER_HOUR', '5000').rateLimitPerHour).toBe(1000)
    expect(t('AI_RATE_LIMIT_PER_DAY', '0').rateLimitPerDay).toBe(1)
    expect(t('AI_RATE_LIMIT_PER_DAY', '99999').rateLimitPerDay).toBe(10000)
  })

  it('非數字使用預設值', () => {
    for (const v of ['abc', '', '   ', 'NaN', 'Infinity']) {
      const c = loadConfig({
        AI_MAX_OUTPUT_TOKENS: v,
        AI_MAX_INPUT_CHARS: v,
        AI_DAILY_BUDGET_USD: v,
        AI_RATE_LIMIT_PER_HOUR: v,
        AI_RATE_LIMIT_PER_DAY: v,
      })
      expect(c.maxOutputTokens).toBe(16000)
      expect(c.maxInputChars).toBe(5000)
      expect(c.dailyBudgetUsd).toBe(5)
      expect(c.rateLimitPerHour).toBe(10)
      expect(c.rateLimitPerDay).toBe(30)
    }
  })

  it('整數欄位取整數，預算保留小數', () => {
    expect(loadConfig({ AI_MAX_OUTPUT_TOKENS: '2000.9' }).maxOutputTokens).toBe(2000)
  })

  it('AI_EFFORT 容忍大小寫與空白，其餘用 low', () => {
    expect(loadConfig({ AI_EFFORT: 'medium' }).effort).toBe('medium')
    expect(loadConfig({ AI_EFFORT: ' HIGH ' }).effort).toBe('high')
    expect(loadConfig({ AI_EFFORT: 'max' }).effort).toBe('low')
    expect(loadConfig({ AI_EFFORT: '' }).effort).toBe('low')
  })

  it('AI_MODEL 去除空白，空字串用預設值', () => {
    expect(loadConfig({ AI_MODEL: '  claude-sonnet-5-5  ' }).model).toBe('claude-sonnet-5-5')
    expect(loadConfig({ AI_MODEL: '' }).model).toBe('claude-opus-5-5')
  })

  it('ANTHROPIC_API_KEY 處理空白', () => {
    expect(loadConfig({ ANTHROPIC_API_KEY: '' }).apiKey).toBeUndefined()
    expect(loadConfig({ ANTHROPIC_API_KEY: '   ' }).apiKey).toBeUndefined()
    expect(loadConfig({ ANTHROPIC_API_KEY: '  sk-test  ' }).apiKey).toBe('sk-test')
  })

  it('不修改傳入的 env', () => {
    const env = { ANTHROPIC_API_KEY: '  sk-test  ', AI_EFFORT: ' HIGH ' }
    const copy = { ...env }
    loadConfig(env)
    expect(env).toEqual(copy)
  })
})

describe('isRealAnalysisEnabled', () => {
  it('有金鑰且預算大於 0 才啟用', () => {
    expect(isRealAnalysisEnabled(loadConfig({ ANTHROPIC_API_KEY: 'sk-test' }))).toBe(true)
    expect(isRealAnalysisEnabled(loadConfig({}))).toBe(false)
    expect(
      isRealAnalysisEnabled(loadConfig({ ANTHROPIC_API_KEY: 'sk-test', AI_DAILY_BUDGET_USD: '0' }))
    ).toBe(false)
  })
})
