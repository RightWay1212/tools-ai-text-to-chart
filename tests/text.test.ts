import { describe, expect, it } from 'vitest'
import { MAX_TEXT_LENGTH, SAMPLE_TEXT, canAnalyze, countChars, isBlank } from '@/lib/text'

describe('countChars', () => {
  it('counts by code point', () => {
    expect(countChars('')).toBe(0)
    expect(countChars('abc')).toBe(3)
    expect(countChars('全形字')).toBe(3)
    expect(countChars('a😀b')).toBe(3)
    expect(countChars('a\nb')).toBe(3)
  })

  it('sample text has a positive count', () => {
    expect(countChars(SAMPLE_TEXT)).toBeGreaterThan(0)
  })
})

describe('isBlank', () => {
  it('treats whitespace-only text as blank', () => {
    for (const s of ['', '   ', '\u3000\u3000', '\n\t']) expect(isBlank(s)).toBe(true)
    expect(isBlank('a')).toBe(false)
  })
})

describe('canAnalyze', () => {
  it('allows exactly the limit and rejects one more', () => {
    expect(canAnalyze('a'.repeat(MAX_TEXT_LENGTH))).toBe(true)
    expect(canAnalyze('a'.repeat(MAX_TEXT_LENGTH + 1))).toBe(false)
  })

  it('counts emoji as one char against the limit', () => {
    expect(canAnalyze('😀'.repeat(MAX_TEXT_LENGTH))).toBe(true)
  })

  it('rejects blank text', () => {
    expect(canAnalyze('')).toBe(false)
    expect(canAnalyze('\u3000')).toBe(false)
    expect(canAnalyze(SAMPLE_TEXT)).toBe(true)
  })
})
