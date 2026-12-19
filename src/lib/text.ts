// 文字輸入的純函式與常數。
// 注意單位：字數與長度上限以 Unicode 字元（code point）計算，
// 但分析結果的標記範圍（見 analysis.ts）使用 JS 字串索引（UTF-16 code unit）。兩者不可混用。

export const MAX_TEXT_LENGTH = 5000

export const SAMPLE_TEXT =
  '2026 年兒童社會情緒學習平台各主題參與人數：情緒覺察 1,240 人（86% 完成率）、語用溝通 980 人（78% 完成率）、人際界線 850 人（82% 完成率）、學校適應 1,120 人（91% 完成率）。第一季至第四季互動次數分別為 3,200 次、4,150 次、5,400 次、6,850 次。'

/** 以 code point 計算字數（emoji 算一個字）。 */
export function countChars(text: string): number {
  let n = 0
  for (const _ of text) n++
  return n
}

/** 空字串或只含空白（含全形空白、換行、Tab）視為空白。 */
export function isBlank(text: string): boolean {
  return text.trim() === ''
}

export function isOverLimit(text: string): boolean {
  return countChars(text) > MAX_TEXT_LENGTH
}

/** 非空白且未超過上限才可分析；剛好 MAX_TEXT_LENGTH 字可以。 */
export function canAnalyze(text: string): boolean {
  return !isBlank(text) && !isOverLimit(text)
}
