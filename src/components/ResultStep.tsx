'use client'

import { useId } from 'react'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PALETTES, chartLabel } from '@/lib/catalog'
import type { Suggestion } from '@/lib/analysis'
import type { VisualSettings } from '@/lib/settings'
import { chartStats, formatStat } from '@/lib/stats'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary'
const secondaryBtn =
  'rounded-full grad-border-white px-gutter-lg py-gutter-sm text-label-lg text-light-on-surface hover:bg-aqua-tint ' +
  focusRing

const AXIS_COLOR = 'var(--color-light-outline-variant)'
const TEXT_COLOR = 'var(--color-light-on-surface-variant)'

export default function ResultStep(props: {
  suggestion: Suggestion
  settings: VisualSettings
  onBack: () => void
}) {
  const { suggestion, settings, onBack } = props
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const palette = PALETTES.find(p => p.id === settings.palette) ?? PALETTES[0]
  const colors = palette.colors
  const data = suggestion.data.filter(d => Number.isFinite(d.value))
  const stats = chartStats(data)
  const ariaLabel = `${chartLabel('bar')}，配色：${palette.label}，標題：${suggestion.title}`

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
        { label: '最高值', value: formatStat(stats.max) },
        { label: '平均值', value: formatStat(stats.average) },
        { label: '最高項目', value: stats.maxLabel },
      ]
    : []

  return (
    <main className='flex min-w-0 flex-col gap-gutter-lg'>
      <div className='flex flex-wrap items-center justify-between gap-gutter-sm'>
        <h2 className='min-w-0 break-words font-headline text-headline-md text-light-on-surface'>
          {suggestion.title}
        </h2>
        <p className='rounded-full bg-mint-tint px-gutter-md py-gutter-xs text-label-sm text-light-on-secondary-container'>
          示範資料
        </p>
      </div>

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
                  <Tooltip formatter={v => formatStat(Number(v))} />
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
      </div>
    </main>
  )
}
