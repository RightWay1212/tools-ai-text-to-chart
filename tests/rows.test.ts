import { describe, expect, it } from 'vitest'
import { chartStats } from '@/lib/stats'
import {
  addRow,
  defaultLabel,
  parseValue,
  removeRow,
  setRowLabel,
  setRowValue,
  toEditRows,
  type EditRow,
  type RowsResult,
} from '@/lib/rows'

const mk = (n: number): EditRow[] =>
  Array.from({ length: n }, (_, i) => ({ id: i + 1, label: `項目 ${i + 1}`, value: i + 1 }))

function rowsOf(r: RowsResult): EditRow[] {
  if (!r.ok) throw new Error(r.error)
  return r.rows
}

describe('parseValue', () => {
  it('accepts decimal numbers', () => {
    expect(parseValue('42')).toEqual({ ok: true, value: 42 })
    expect(parseValue(' 3.5 ')).toEqual({ ok: true, value: 3.5 })
    expect(parseValue('-7')).toEqual({ ok: true, value: -7 })
    expect(parseValue('1e3')).toEqual({ ok: true, value: 1000 })
    expect(parseValue('.5')).toEqual({ ok: true, value: 0.5 })
    expect(parseValue('　8　')).toEqual({ ok: true, value: 8 })
  })

  it('normalizes -0 to 0', () => {
    const r = parseValue('-0')
    expect(r.ok && Object.is(r.value, 0)).toBe(true)
  })

  it('rejects empty input', () => {
    expect(parseValue('')).toEqual({ ok: false, error: '請輸入數值' })
    expect(parseValue('   ')).toEqual({ ok: false, error: '請輸入數值' })
  })

  it('rejects invalid formats', () => {
    for (const s of ['abc', 'NaN', 'Infinity', '-Infinity', '0x10', '1,200']) {
      expect(parseValue(s)).toEqual({ ok: false, error: '請輸入有效的數字' })
    }
  })

  it('rejects out-of-range values', () => {
    expect(parseValue('1e999')).toEqual({ ok: false, error: '數值超出範圍' })
  })
})

describe('addRow', () => {
  it('appends a default row without mutating the input', () => {
    const rows = Object.freeze(mk(2)) as EditRow[]
    const out = rowsOf(addRow(rows, 9))
    expect(out).toHaveLength(3)
    expect(out[2]).toEqual({ id: 9, label: '項目 3', value: 0 })
    expect(rows).toHaveLength(2)
  })

  it('uses the smallest unused number', () => {
    const rows: EditRow[] = [
      { id: 1, label: '項目 1', value: 1 },
      { id: 2, label: '項目 3', value: 1 },
    ]
    expect(rowsOf(addRow(rows, 3))[2].label).toBe('項目 2')
  })

  it('allows 20 rows but not 21', () => {
    expect(rowsOf(addRow(mk(19), 100))).toHaveLength(20)
    const full = mk(20)
    const r = addRow(full, 100)
    expect(r).toEqual({ ok: false, error: '最多 20 列，無法再新增' })
    expect(full).toHaveLength(20)
  })
})

describe('removeRow', () => {
  it('removes a middle row and keeps order and ids', () => {
    const out = rowsOf(removeRow(mk(3), 2))
    expect(out.map(r => r.id)).toEqual([1, 3])
  })

  it('keeps at least one row', () => {
    expect(removeRow(mk(1), 1)).toEqual({ ok: false, error: '至少要保留 1 列數據' })
  })

  it('errors on unknown id', () => {
    expect(removeRow(mk(2), 99)).toEqual({ ok: false, error: '找不到這一列' })
  })
})

describe('setRowLabel', () => {
  it('trims and clamps to 20 code points', () => {
    expect(rowsOf(setRowLabel(mk(1), 1, '  　ab　 '))[0].label).toBe('ab')
    expect(rowsOf(setRowLabel(mk(1), 1, 'a'.repeat(20)))[0].label).toBe('a'.repeat(20))
    expect(rowsOf(setRowLabel(mk(1), 1, 'a'.repeat(21)))[0].label).toBe('a'.repeat(20))
    expect(rowsOf(setRowLabel(mk(1), 1, '😀'.repeat(21)))[0].label).toBe('😀'.repeat(20))
  })

  it('falls back to a non-conflicting default when blank', () => {
    const out = rowsOf(setRowLabel(mk(2), 2, '   '))
    expect(out[1].label).toBe('項目 2')
    const rows: EditRow[] = [
      { id: 1, label: '項目 1', value: 1 },
      { id: 2, label: 'x', value: 1 },
    ]
    expect(rowsOf(setRowLabel(rows, 2, ''))[1].label).toBe('項目 2')
    expect(defaultLabel(rows)).toBe('項目 2')
  })

  it('errors on unknown id', () => {
    expect(setRowLabel(mk(1), 99, 'a')).toEqual({ ok: false, error: '找不到這一列' })
  })

  it('keeps markup as plain text', () => {
    expect(rowsOf(setRowLabel(mk(1), 1, '<script>alert(1)'))[0].label).toBe('<script>alert(1)')
    expect(rowsOf(setRowLabel(mk(1), 1, '<b>1</b>'))[0].label).toBe('<b>1</b>')
  })
})

describe('setRowValue', () => {
  it('updates only the target row', () => {
    const out = rowsOf(setRowValue(mk(3), 2, '50'))
    expect(out.map(r => r.value)).toEqual([1, 50, 3])
  })

  it('rejects invalid input without touching rows', () => {
    const rows = Object.freeze(mk(2).map(r => Object.freeze(r))) as EditRow[]
    const r = setRowValue(rows, 1, 'abc')
    expect(r.ok).toBe(false)
    expect(rows.map(x => x.value)).toEqual([1, 2])
  })

  it('errors on unknown id', () => {
    expect(setRowValue(mk(1), 99, '5')).toEqual({ ok: false, error: '找不到這一列' })
  })
})

describe('toEditRows', () => {
  it('gives unique ids, drops non-finite values and copies', () => {
    const src = [
      { label: 'a', value: 1 },
      { label: 'b', value: NaN },
      { label: 'c', value: Infinity },
      { label: 'd', value: 4 },
    ]
    const rows = toEditRows(src)
    expect(rows).toEqual([
      { id: 1, label: 'a', value: 1 },
      { id: 2, label: 'd', value: 4 },
    ])
    expect(new Set(rows.map(r => r.id)).size).toBe(rows.length)
    rows[0].value = 999
    expect(src[0].value).toBe(1)
    expect(toEditRows(src, 10)[0].id).toBe(10)
  })
})

describe('integration with chartStats', () => {
  it('reflects edits in stats', () => {
    const rows = mk(3)
    expect(chartStats(rows)?.maxLabel).toBe('項目 3')
    const edited = rowsOf(setRowValue(rows, 1, '100'))
    expect(chartStats(edited)).toMatchObject({ max: 100, maxLabel: '項目 1', average: 35 })
    const added = rowsOf(addRow(rows, 4))
    expect(chartStats(added)).toMatchObject({ count: 4, average: 1.5 })
    const removed = rowsOf(removeRow(rows, 3))
    expect(chartStats(removed)).toMatchObject({ max: 2, maxLabel: '項目 2' })
  })

  it('keeps the first label on ties', () => {
    const tied = rowsOf(setRowValue(mk(3), 1, '3'))
    expect(chartStats(tied)?.maxLabel).toBe('項目 1')
  })
})
