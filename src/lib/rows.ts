// 第 4 步數據列編輯的純函式。長度以 code point 計算，不丟錯誤、不修改傳入的陣列。

import type { DataPoint } from './analysis'
import { clampChars } from './edit'

export type EditRow = { id: number; label: string; value: number }
export type RowsResult = { ok: true; rows: EditRow[] } | { ok: false; error: string }
export type ValueResult = { ok: true; value: number } | { ok: false; error: string }

export const ROWS_MIN = 1
export const ROWS_MAX = 20
export const LABEL_MAX = 20

const NOT_FOUND = '找不到這一列'
const NUMBER_FORMAT = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i

/** 複製資料並依序給 id；只保留有限數。 */
export function toEditRows(data: DataPoint[], startId = 1): EditRow[] {
  const rows: EditRow[] = []
  let id = startId
  for (const d of data) {
    if (!Number.isFinite(d.value)) continue
    rows.push({ id, label: d.label, value: d.value })
    id += 1
  }
  return rows
}

/** 十進位數字（可有正負號、小數、e 記號）；空白、非數字、超出範圍皆回傳錯誤。 */
export function parseValue(input: string): ValueResult {
  const t = input.trim()
  if (t === '') return { ok: false, error: '請輸入數值' }
  if (!NUMBER_FORMAT.test(t)) return { ok: false, error: '請輸入有效的數字' }
  const n = Number(t)
  if (!Number.isFinite(n)) return { ok: false, error: '數值超出範圍' }
  return { ok: true, value: n === 0 ? 0 : n }
}

/** 「項目 N」，N 為其他列尚未使用的最小正整數。 */
export function defaultLabel(rows: EditRow[], excludeId?: number): string {
  const used = new Set(rows.filter(r => r.id !== excludeId).map(r => r.label))
  let n = 1
  while (used.has(`項目 ${n}`)) n += 1
  return `項目 ${n}`
}

export function addRow(rows: EditRow[], newId: number): RowsResult {
  if (rows.length >= ROWS_MAX) return { ok: false, error: `最多 ${ROWS_MAX} 列，無法再新增` }
  return { ok: true, rows: [...rows, { id: newId, label: defaultLabel(rows), value: 0 }] }
}

export function removeRow(rows: EditRow[], id: number): RowsResult {
  if (rows.length <= ROWS_MIN) return { ok: false, error: '至少要保留 1 列數據' }
  if (!rows.some(r => r.id === id)) return { ok: false, error: NOT_FOUND }
  return { ok: true, rows: rows.filter(r => r.id !== id) }
}

export function setRowLabel(rows: EditRow[], id: number, input: string): RowsResult {
  if (!rows.some(r => r.id === id)) return { ok: false, error: NOT_FOUND }
  const t = clampChars(input.trim(), LABEL_MAX).trim()
  const label = t === '' ? defaultLabel(rows, id) : t
  return { ok: true, rows: rows.map(r => (r.id === id ? { ...r, label } : r)) }
}

export function setRowValue(rows: EditRow[], id: number, input: string): RowsResult {
  const parsed = parseValue(input)
  if (!parsed.ok) return parsed
  if (!rows.some(r => r.id === id)) return { ok: false, error: NOT_FOUND }
  return { ok: true, rows: rows.map(r => (r.id === id ? { ...r, value: parsed.value } : r)) }
}
