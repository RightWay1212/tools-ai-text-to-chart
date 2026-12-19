'use client'

import { useId, useRef, useState } from 'react'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import RowsEditor from '@/components/RowsEditor'
import { PALETTES, chartLabel } from '@/lib/catalog'
import type { Suggestion } from '@/lib/analysis'
import type { VisualSettings } from '@/lib/settings'
import { chartStats, formatStat } from '@/lib/stats'
import { TITLE_MAX, UNIT_MAX, clampChars, normalizeTitle, normalizeUnit } from '@/lib/edit'
import { toEditRows } from '@/lib/rows'
import { buildCsv, csvFilename, pngFilename, svgFilename } from '@/lib/exportCsv'
import { buildSvg } from '@/lib/exportSvg'
import { PNG_SCALE, pngErrorMessage } from '@/lib/exportPng'
import { PngError, svgToPngBlob } from '@/lib/rasterizeSvg'
import { copyErrorMessage, copyPngToClipboard, type ClipboardEnv } from '@/lib/copyImage'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary'
const secondaryBtn =
  'rounded-full grad-border-white px-gutter-lg py-gutter-sm text-label-lg text-light-on-surface hover:bg-aqua-tint ' +
  focusRing
const inputCls =
  'w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm text-light-on-surface ' +
  focusRing

const AXIS_COLOR = 'var(--color-light-outline-variant)'
const TEXT_COLOR = 'var(--color-light-on-surface-variant)'

// 每個欄位都先確認全域物件存在，避免在非瀏覽器環境丟出例外。
const readEnv = (): ClipboardEnv => ({
  isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : undefined,
  clipboard:
    typeof navigator !== 'undefined'
      ? (navigator.clipboard as unknown as ClipboardEnv['clipboard'])
      : undefined,
  ClipboardItem:
    typeof window !== 'undefined'
      ? (window.ClipboardItem as unknown as ClipboardEnv['ClipboardItem'])
      : undefined,
})

export default function ResultStep(props: {
  suggestion: Suggestion
  settings: VisualSettings
  onBack: () => void
}) {
  const { suggestion, settings, onBack } = props
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  // 編輯內容只存在元件內；離開第 4 步會卸載，再進入時由 suggestion 重新初始化。
  const [titleInput, setTitleInput] = useState(suggestion.title)
  const [unitInput, setUnitInput] = useState(suggestion.unit ?? '')
  const title = normalizeTitle(titleInput, suggestion.title)
  const unit = normalizeUnit(unitInput)
  const palette = PALETTES.find(p => p.id === settings.palette) ?? PALETTES[0]
  const colors = palette.colors
  const [rows, setRows] = useState(() => toEditRows(suggestion.data))
  const [downloadError, setDownloadError] = useState('')
  const [pngBusy, setPngBusy] = useState(false)
  const [copyBusy, setCopyBusy] = useState(false)
  const [copyStatus, setCopyStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const idCounter = useRef(rows.length)
  const nextId = () => {
    idCounter.current += 1
    return idCounter.current
  }
  const data = rows.map(({ label, value }) => ({ label, value }))
  const stats = chartStats(data)
  const ariaLabel = `${chartLabel('bar')}，配色：${palette.label}，標題：${title}`

  // CSV、SVG、PNG 共用；錯誤訊息一致，成功則清除。
  const triggerDownload = (blob: Blob, filename: string) => {
    try {
      if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
        setDownloadError('瀏覽器不支援下載')
        return
      }
      const url = URL.createObjectURL(blob)
      // 延後釋放，避免部分瀏覽器在下載開始前 URL 就失效。
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      try {
        a.click()
      } finally {
        a.remove()
      }
      setDownloadError('')
    } catch (e) {
      setDownloadError(`下載失敗：${e instanceof Error ? e.message : '未知原因'}`)
    }
  }

  const onDownloadCsv = () =>
    triggerDownload(
      new Blob([buildCsv(title, unit, data)], { type: 'text/csv;charset=utf-8' }),
      csvFilename(title),
    )
  const onDownloadSvg = () =>
    triggerDownload(
      new Blob([buildSvg(title, unit, data, { colors, style: settings.style })], {
        type: 'image/svg+xml;charset=utf-8',
      }),
      svgFilename(title),
    )
  const onDownloadPng = async () => {
    if (pngBusy) return
    if (data.length === 0) {
      setDownloadError(pngErrorMessage('empty'))
      return
    }
    setPngBusy(true)
    try {
      const svg = buildSvg(title, unit, data, { colors, style: settings.style })
      const blob = await svgToPngBlob(svg, 640, 400, PNG_SCALE)
      triggerDownload(blob, pngFilename(title))
    } catch (e) {
      setDownloadError(
        e instanceof PngError
          ? pngErrorMessage(e.code, e.message)
          : pngErrorMessage('unknown', e instanceof Error ? e.message : undefined),
      )
    } finally {
      setPngBusy(false)
    }
  }

  const pngFailText = (e: unknown): string =>
    e instanceof PngError
      ? pngErrorMessage(e.code, e.message)
      : pngErrorMessage('unknown', e instanceof Error ? e.message : undefined)

  const onCopyImage = async () => {
    if (copyBusy) return
    if (data.length === 0) {
      setCopyStatus({ kind: 'error', text: copyErrorMessage('empty') })
      return
    }
    const env = readEnv()
    setCopyBusy(true)
    setCopyStatus(null)
    try {
      // 注意：svgToPngBlob 與 copyPngToClipboard 之間不得有 await，
      // 讓 clipboard.write 留在使用者手勢的同步堆疊內（Safari 需求）。
      const blobPromise = svgToPngBlob(
        buildSvg(title, unit, data, { colors, style: settings.style }),
        640,
        400,
        PNG_SCALE,
      )
      const result = await copyPngToClipboard(env, blobPromise)
      if (result.ok) {
        setCopyStatus({ kind: 'ok', text: '已複製圖片' })
      } else {
        setCopyStatus({
          kind: 'error',
          text:
            result.code === 'convert'
              ? pngFailText(result.cause)
              : copyErrorMessage(result.code, result.detail),
        })
      }
    } catch (e) {
      setCopyStatus({
        kind: 'error',
        text: copyErrorMessage('unknown', e instanceof Error ? e.message : undefined),
      })
    } finally {
      setCopyBusy(false)
    }
  }

  const fillFor = (i: number): string => {
    const k = i % colors.length
    if (settings.style === 'flat') return colors[k]
    if (settings.style === 'outline') return 'none'
    return `url(#${uid}-g${k})`
  }
  const strokeFor = (i: number): string | undefined =>
    settings.style === 'outline' ? colors[i % colors.length] : undefined

  const cards: Array<{ label: string; value: string }> = stats
    ? [
        { label: '最高值', value: formatStat(stats.max) + unit },
        { label: '平均值', value: formatStat(stats.average) + unit },
        { label: '最高項目', value: stats.maxLabel },
      ]
    : []

  return (
    <main className='flex min-w-0 flex-col gap-gutter-lg'>
      <div className='flex flex-wrap items-center justify-between gap-gutter-sm'>
        <h2 className='min-w-0 break-words font-headline text-headline-md text-light-on-surface'>
          {title}
        </h2>
        <p className='rounded-full bg-mint-tint px-gutter-md py-gutter-xs text-label-sm text-light-on-secondary-container'>
          示範資料
        </p>
      </div>

      <section aria-label='編輯' className='grid grid-cols-1 gap-gutter-md sm:grid-cols-2'>
        <div className='flex min-w-0 flex-col gap-gutter-xs'>
          <label htmlFor={`${uid}-title`} className='text-label-sm text-light-on-surface-variant'>
            標題
          </label>
          <input
            id={`${uid}-title`}
            type='text'
            value={titleInput}
            maxLength={TITLE_MAX}
            onChange={e => setTitleInput(clampChars(e.target.value, TITLE_MAX))}
            onBlur={() => setTitleInput(title)}
            className={inputCls}
          />
        </div>
        <div className='flex min-w-0 flex-col gap-gutter-xs'>
          <label htmlFor={`${uid}-unit`} className='text-label-sm text-light-on-surface-variant'>
            單位
          </label>
          <input
            id={`${uid}-unit`}
            type='text'
            value={unitInput}
            maxLength={UNIT_MAX}
            onChange={e => setUnitInput(clampChars(e.target.value, UNIT_MAX))}
            onBlur={() => setUnitInput(unit)}
            className={inputCls}
          />
        </div>
      </section>

      <RowsEditor rows={rows} onChange={setRows} nextId={nextId} />

      {stats ? (
        <>
          <section aria-label='統計' className='grid grid-cols-1 gap-gutter-md sm:grid-cols-3'>
            {cards.map(c => (
              <div
                key={c.label}
                className='grad-border-white flex min-w-0 flex-col gap-gutter-xs rounded-xl p-gutter-md'
              >
                <span className='text-label-sm text-light-on-surface-variant'>{c.label}</span>
                <span className='break-words text-title-md text-light-on-surface'>{c.value}</span>
              </div>
            ))}
          </section>

          <section className='grad-border-white flex min-w-0 flex-col gap-gutter-md rounded-xl p-gutter-md sm:p-gutter-xl'>
            {settings.chartType !== 'bar' && (
              <p className='text-label-sm text-light-on-surface-variant'>
                其他圖表類型將於後續開放，目前以長條圖顯示
              </p>
            )}
            {unit !== '' && (
              <p className='break-words text-label-sm text-light-on-surface-variant'>單位：{unit}</p>
            )}
            <div role='img' aria-label={ariaLabel} className='h-72 w-full min-w-0'>
              <ResponsiveContainer width='100%' height='100%'>
                <BarChart data={data} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                  <defs>
                    {colors.map((c, k) => (
                      <linearGradient key={k} id={`${uid}-g${k}`} x1='0' y1='0' x2='0' y2='1'>
                        <stop offset='0' stopColor={c} />
                        <stop offset='1' stopColor={colors[(k + 2) % colors.length]} />
                      </linearGradient>
                    ))}
                  </defs>
                  <XAxis
                    dataKey='label'
                    stroke={AXIS_COLOR}
                    tick={{ fill: TEXT_COLOR, fontSize: 12 }}
                  />
                  <YAxis
                    stroke={AXIS_COLOR}
                    tick={{ fill: TEXT_COLOR, fontSize: 12 }}
                    tickFormatter={(v: number) => formatStat(v)}
                  />
                  <Tooltip formatter={v => formatStat(Number(v)) + unit} />
                  <Bar dataKey='value' radius={[4, 4, 0, 0]} strokeWidth={2}>
                    {data.map((_, i) => (
                      <Cell key={i} fill={fillFor(i)} stroke={strokeFor(i)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ul className='sr-only'>
              {data.map((d, i) => (
                <li key={i}>
                  {d.label}：{formatStat(d.value)}
                  {unit}
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <p
          role='status'
          className='rounded-md bg-light-surface-container-low px-gutter-md py-gutter-lg text-center text-label-lg text-light-on-surface-variant'
        >
          沒有可顯示的數據
        </p>
      )}

      <div className='flex flex-wrap items-center justify-between gap-gutter-md'>
        <button type='button' onClick={onBack} className={secondaryBtn}>
          上一步
        </button>
        <div className='flex min-w-0 flex-wrap items-center gap-gutter-md'>
          {downloadError !== '' && (
            <p role='alert' className='min-w-0 break-words text-label-sm text-light-on-surface-variant'>
              {downloadError}
            </p>
          )}
          {copyStatus !== null && (
            <p
              role={copyStatus.kind === 'ok' ? 'status' : 'alert'}
              className='min-w-0 break-words text-label-sm text-light-on-surface-variant'
            >
              {copyStatus.text}
            </p>
          )}
          <button
            type='button'
            onClick={onDownloadCsv}
            disabled={data.length === 0}
            className={secondaryBtn + ' disabled:cursor-not-allowed disabled:opacity-50'}
          >
            下載 CSV
          </button>
          <button
            type='button'
            onClick={onDownloadSvg}
            disabled={data.length === 0}
            className={secondaryBtn + ' disabled:cursor-not-allowed disabled:opacity-50'}
          >
            下載 SVG
          </button>
          <button
            type='button'
            onClick={onDownloadPng}
            disabled={data.length === 0 || pngBusy}
            className={secondaryBtn + ' disabled:cursor-not-allowed disabled:opacity-50'}
          >
            下載 PNG
          </button>
          <button
            type='button'
            onClick={onCopyImage}
            disabled={data.length === 0 || copyBusy}
            className={secondaryBtn + ' disabled:cursor-not-allowed disabled:opacity-50'}
          >
            複製圖片
          </button>
        </div>
      </div>
    </main>
  )
}
