import { describe, expect, it } from 'vitest'
import { TITLE_MAX, UNIT_MAX, clampChars, normalizeTitle, normalizeUnit } from '@/lib/edit'

describe('clampChars', () => {
  it('returns text unchanged when within the limit', () => {
    expect(clampChars('abc', 10)).toBe('abc')
    expect(clampChars('abcde', 5)).toBe('abcde')
  })

  it('truncates to the limit', () => {
    expect(clampChars('abcdefghij', 4)).toBe('abcd')
  })

  it('counts emoji as one char without breaking them', () => {
    const out = clampChars('😀'.repeat(11), 10)
    expect(out).toBe('😀'.repeat(10))
    expect(Array.from(out)).toHaveLength(10)
  })

  it('does not trim', () => {
    expect(clampChars('  ab ', 10)).toBe('  ab ')
    expect(clampChars('  ab ', 4)).toBe('  ab')
  })
})

describe('normalizeTitle', () => {
  it('trims half-width and full-width spaces', () => {
    expect(normalizeTitle('  新標題　', '原')).toBe('新標題')
  })

  it('returns fallback for empty or blank input', () => {
    expect(normalizeTitle('', '原標題')).toBe('原標題')
    expect(normalizeTitle('  \n\t　', '原標題')).toBe('原標題')
  })

  it('keeps exactly 40 chars and clamps 41', () => {
    expect(normalizeTitle('字'.repeat(TITLE_MAX), 'x')).toBe('字'.repeat(40))
    expect(normalizeTitle('字'.repeat(41), 'x')).toBe('字'.repeat(40))
  })

  it('trims before clamping', () => {
    expect(normalizeTitle(' '.repeat(3) + '字'.repeat(40), 'x')).toBe('字'.repeat(40))
  })

  it('keeps script strings as plain text', () => {
    expect(normalizeTitle('<script>alert(1)</script>', 'x')).toBe('<script>alert(1)</script>')
  })
})

describe('normalizeUnit', () => {
  it('returns empty string for undefined and empty', () => {
    expect(normalizeUnit(undefined)).toBe('')
    expect(normalizeUnit('')).toBe('')
  })

  it('trims', () => {
    expect(normalizeUnit('  %  ')).toBe('%')
  })

  it('keeps exactly 10 chars and clamps 11', () => {
    expect(normalizeUnit('a'.repeat(UNIT_MAX))).toBe('a'.repeat(10))
    expect(normalizeUnit('a'.repeat(11))).toBe('a'.repeat(10))
  })
})
