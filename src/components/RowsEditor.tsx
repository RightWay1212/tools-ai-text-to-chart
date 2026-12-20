'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { clampChars } from '@/lib/edit'
import {
  LABEL_MAX,
  ROWS_MAX,
  ROWS_MIN,
  addRow,
  removeRow,
  setRowLabel,
  setRowValue,
  type EditRow,
} from '@/lib/rows'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary'
const secondaryBtn =
  'rounded-full grad-border-white px-gutter-lg py-gutter-sm text-label-lg text-light-on-surface hover:bg-aqua-tint disabled:cursor-not-allowed disabled:opacity-50 ' +
  focusRing
const inputCls =
  'w-full min-w-0 rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm text-light-on-surface ' +
  focusRing

type Pending = { kind: 'label' | 'value' | 'del'; id: number }

export default function RowsEditor(props: {
  rows: EditRow[]
  onChange: (rows: EditRow[]) => void
  nextId: () => number
}) {
  const { rows, onChange, nextId } = props
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [labelDrafts, setLabelDrafts] = useState<Record<number, string>>({})
  const [valueDrafts, setValueDrafts] = useState<Record<number, string>>({})
  const [errors, setErrors] = useState<Record<number, string>>({})
  const refs = useRef(new Map<string, HTMLElement | null>())
  const pending = useRef<Pending | null>(null)

  useEffect(() => {
    const p = pending.current
    if (!p) return
    pending.current = null
    refs.current.get(`${p.kind}-${p.id}`)?.focus()
  }, [rows])

  const omit = <T,>(rec: Record<number, T>, id: number): Record<number, T> => {
    const next = { ...rec }
    delete next[id]
    return next
  }

  const onAdd = () => {
    const id = nextId()
    const r = addRow(rows, id)
    if (!r.ok) return
    pending.current = { kind: 'label', id }
    onChange(r.rows)
  }

  const onRemove = (id: number) => {
    const idx = rows.findIndex(r => r.id === id)
    const r = removeRow(rows, id)
    if (!r.ok) return
    const target = rows[idx + 1] ?? rows[idx - 1]
    if (target) pending.current = { kind: 'del', id: target.id }
    setLabelDrafts(d => omit(d, id))
    setValueDrafts(d => omit(d, id))
    setErrors(e => omit(e, id))
    onChange(r.rows)
  }

  const onLabel = (id: number, text: string) => {
    const draft = clampChars(text, LABEL_MAX)
    setLabelDrafts(d => ({ ...d, [id]: draft }))
    const r = setRowLabel(rows, id, draft)
    if (r.ok) onChange(r.rows)
  }

  const onValue = (id: number, text: string) => {
    setValueDrafts(d => ({ ...d, [id]: text }))
    const r = setRowValue(rows, id, text)
    if (r.ok) {
      setErrors(e => omit(e, id))
      onChange(r.rows)
    } else {
      setErrors(e => ({ ...e, [id]: r.error }))
    }
  }

  // Enter 移到下一格：標籤 → 同一列數值 → 下一列標籤；最後一列的數值按 Enter 新增一列。
  // 輸入法選字中、或數值有錯誤時不移動。
  const onEnter = (e: KeyboardEvent<HTMLInputElement>, kind: 'label' | 'value', id: number) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    if (kind === 'label') {
      refs.current.get(`value-${id}`)?.focus()
      return
    }
    if (errors[id]) return
    const next = rows[rows.findIndex(r => r.id === id) + 1]
    if (next) refs.current.get(`label-${next.id}`)?.focus()
    else onAdd()
  }

  const atMax = rows.length >= ROWS_MAX
  const atMin = rows.length <= ROWS_MIN

  return (
    <section aria-label='數據列' className='flex min-w-0 flex-col gap-gutter-md'>
      <ul className='flex min-w-0 flex-col gap-gutter-md'>
        {rows.map((row, i) => {
          const n = i + 1
          const err = errors[row.id]
          return (
            <li key={row.id} className='flex min-w-0 flex-col gap-gutter-xs'>
              <div className='grid min-w-0 grid-cols-1 gap-gutter-sm sm:grid-cols-[1fr_1fr_auto] sm:items-center'>
                <input
                  ref={el => {
                    refs.current.set(`label-${row.id}`, el)
                  }}
                  type='text'
                  aria-label={`第 ${n} 列標籤`}
                  value={labelDrafts[row.id] ?? row.label}
                  onChange={e => onLabel(row.id, e.target.value)}
                  onKeyDown={e => onEnter(e, 'label', row.id)}
                  onBlur={() => setLabelDrafts(d => omit(d, row.id))}
                  className={inputCls}
                />
                <input
                  ref={el => {
                    refs.current.set(`value-${row.id}`, el)
                  }}
                  type='text'
                  inputMode='decimal'
                  aria-label={`第 ${n} 列數值`}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={err ? `${uid}-err-${row.id}` : undefined}
                  value={valueDrafts[row.id] ?? String(row.value)}
                  onChange={e => onValue(row.id, e.target.value)}
                  onKeyDown={e => onEnter(e, 'value', row.id)}
                  onBlur={() => {
                    if (!errors[row.id]) setValueDrafts(d => omit(d, row.id))
                  }}
                  className={inputCls}
                />
                <button
                  ref={el => {
                    refs.current.set(`del-${row.id}`, el)
                  }}
                  type='button'
                  aria-label={`刪除第 ${n} 列`}
                  disabled={atMin}
                  onClick={() => onRemove(row.id)}
                  className={secondaryBtn}
                >
                  刪除
                </button>
              </div>
              {err && (
                <p
                  id={`${uid}-err-${row.id}`}
                  role='alert'
                  className='break-words text-label-sm text-light-on-surface-variant'
                >
                  {err}
                </p>
              )}
            </li>
          )
        })}
      </ul>
      <div className='flex flex-wrap items-center gap-gutter-md'>
        <button type='button' onClick={onAdd} disabled={atMax} className={secondaryBtn}>
          新增
        </button>
        {atMax && (
          <p role='status' className='text-label-sm text-light-on-surface-variant'>
            最多 {ROWS_MAX} 列
          </p>
        )}
        {atMin && (
          <p role='status' className='text-label-sm text-light-on-surface-variant'>
            至少要保留 1 列數據
          </p>
        )}
      </div>
    </section>
  )
}
