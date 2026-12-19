// 圖表編輯的純函式。長度一律以 code point 計算（emoji 算一個字），不丟錯誤、不修改輸入。

export const TITLE_MAX = 40
export const UNIT_MAX = 10

/** 以 code point 截斷到 max 字，不拆開 surrogate pair，不 trim。 */
export function clampChars(text: string, max: number): string {
  const chars = Array.from(text)
  if (chars.length <= max) return text
  return chars.slice(0, Math.max(0, max)).join('')
}

/** 先 trim 再截到 40 字；結果為空時原樣回傳 fallback。 */
export function normalizeTitle(input: string, fallback: string): string {
  const t = clampChars(input.trim(), TITLE_MAX)
  return t === '' ? fallback : t
}

/** 先 trim 再截到 10 字；undefined 回傳空字串。 */
export function normalizeUnit(input: string | undefined): string {
  if (input === undefined) return ''
  return clampChars(input.trim(), UNIT_MAX)
}
