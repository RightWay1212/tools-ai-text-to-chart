'use client'

import { useId } from 'react'
import {
  CHART_STYLES,
  PALETTES,
  chartLabel,
  type ChartStyle,
  type ChartType,
  type PaletteId,
} from '@/lib/catalog'
import type { Suggestion } from '@/lib/analysis'
import { mvpChartTypes, previewValues, type PreviewPoint, type VisualSettings } from '@/lib/settings'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary'
const primaryBtn =
  'rounded-full bg-gradient-to-r from-light-primary to-blue-grad-start px-gutter-lg py-gutter-sm text-label-lg text-light-on-primary disabled:cursor-not-allowed disabled:opacity-50 ' +
  focusRing
const secondaryBtn =
  'rounded-full grad-border-white px-gutter-lg py-gutter-sm text-label-lg text-light-on-surface hover:bg-aqua-tint ' +
  focusRing

type Option<T extends string> = { id: T; label: string; colors?: readonly string[] }

function RadioGroup<T extends string>(props: {
  legend: string
  name: string
  value: T
  options: ReadonlyArray<Option<T>>
  onChange: (v: T) => void
}) {
  const { legend, name, value, options, onChange } = props
  return (
    <fieldset className='flex min-w-0 flex-col'>
      <legend className='mb-gutter-sm text-title-md text-light-on-surface'>{legend}</legend>
      <div className='grid grid-cols-1 gap-gutter-sm sm:grid-cols-2'>
        {options.map(o => {
          const checked = o.id === value
          return (
            <label
              key={o.id}
              className={
                'flex cursor-pointer items-center gap-gutter-sm rounded-xl p-gutter-md text-label-lg text-light-on-surface hover:bg-aqua-tint ' +
                (checked ? 'bg-gradient-to-r from-aqua-soft to-mint-soft' : 'bg-light-surface-container-low')
              }
            >
              <input
                type='radio'
                name={name}
                value={o.id}
                checked={checked}
                onChange={() => onChange(o.id)}
                className={'h-5 w-5 shrink-0 ' + focusRing}
              />
              <span className='min-w-0 flex-1 break-words'>{o.label}</span>
              {o.colors && (
                <span aria-hidden='true' className='flex shrink-0 gap-1'>
                  {o.colors.map((c, i) => (
                    <span key={i} className='h-3 w-3 rounded-full' style={{ backgroundColor: c }} />
                  ))}
                </span>
              )}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

// 預覽座標系（viewBox 320x200）
const W = 320
const H = 200
const L = 16
const R = 304
const TOP = 16
const BASE = 164
const PH = BASE - TOP

function short(label: string): string {
  return Array.from(label).slice(0, 6).join('')
}

function n2(v: number): string {
  return v.toFixed(2)
}

function slicePath(frac: number, start: number, end: number, cx: number, cy: number, ro: number, ri: number): string {
  if (frac >= 0.9999) {
    const circle = (r: number) =>
      `M${n2(cx - r)} ${n2(cy)}a${n2(r)} ${n2(r)} 0 1 0 ${n2(2 * r)} 0a${n2(r)} ${n2(r)} 0 1 0 ${n2(-2 * r)} 0Z`
    return ri > 0 ? circle(ro) + circle(ri) : circle(ro)
  }
  const pt = (r: number, a: number) => `${n2(cx + r * Math.cos(a))} ${n2(cy + r * Math.sin(a))}`
  const large = frac > 0.5 ? 1 : 0
  let d = `M${pt(ro, start)}A${n2(ro)} ${n2(ro)} 0 ${large} 1 ${pt(ro, end)}`
  if (ri > 0) d += `L${pt(ri, end)}A${n2(ri)} ${n2(ri)} 0 ${large} 0 ${pt(ri, start)}Z`
  else d += `L${n2(cx)} ${n2(cy)}Z`
  return d
}

function Chart(props: {
  type: ChartType
  style: ChartStyle
  colors: readonly string[]
  points: PreviewPoint[]
  uid: string
  label: string
}) {
  const { type, style, colors, points, uid, label } = props
  const n = points.length

  const paint = (i: number) => {
    const c = colors[i % colors.length]
    if (style === 'flat') return { fill: c }
    if (style === 'outline') return { fill: 'none', stroke: c, strokeWidth: 2 }
    return { fill: `url(#${uid}-g${i % colors.length})` }
  }

  const defs = (
    <defs>
      {colors.map((c, k) => (
        <linearGradient key={k} id={`${uid}-g${k}`} x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stopColor={c} />
          <stop offset='1' stopColor={colors[(k + 2) % colors.length]} />
        </linearGradient>
      ))}
    </defs>
  )

  const axisClass = 'stroke-light-outline-variant'
  const textClass = 'fill-light-on-surface-variant'
  let body: React.ReactNode = null

  if (type === 'bar') {
    const slot = (R - L) / n
    body = (
      <>
        <line x1={L} y1={BASE} x2={R} y2={BASE} className={axisClass} />
        {points.map((p, i) => {
          const h = p.ratio * PH
          const bw = slot * 0.6
          const x = L + slot * i + (slot - bw) / 2
          return (
            <g key={i}>
              <rect x={x} y={BASE - h} width={bw} height={h} rx={2} {...paint(i)} />
              <text x={x + bw / 2} y={184} textAnchor='middle' fontSize={10} className={textClass}>
                {short(p.label)}
              </text>
            </g>
          )
        })}
      </>
    )
  } else if (type === 'hbar') {
    const x0 = 92
    const slot = PH / n
    body = (
      <>
        <line x1={x0} y1={TOP} x2={x0} y2={BASE} className={axisClass} />
        {points.map((p, i) => {
          const bh = slot * 0.6
          const y = TOP + slot * i + (slot - bh) / 2
          return (
            <g key={i}>
              <rect x={x0} y={y} width={p.ratio * (R - x0)} height={bh} rx={2} {...paint(i)} />
              <text x={L} y={y + bh / 2} dy='0.35em' fontSize={10} className={textClass}>
                {short(p.label)}
              </text>
            </g>
          )
        })}
      </>
    )
  } else if (type === 'line' || type === 'area') {
    const xs = points.map((_, i) => (n === 1 ? (L + R) / 2 : L + (i * (R - L)) / (n - 1)))
    const ys = points.map(p => BASE - p.ratio * PH)
    const line = xs.map((x, i) => `${n2(x)},${n2(ys[i])}`).join(' ')
    body = (
      <>
        <line x1={L} y1={BASE} x2={R} y2={BASE} className={axisClass} />
        {type === 'area' && n > 1 && (
          <polygon
            points={`${n2(xs[0])},${BASE} ${line} ${n2(xs[n - 1])},${BASE}`}
            fillOpacity={style === 'outline' ? 1 : 0.6}
            {...paint(0)}
          />
        )}
        {n > 1 && (
          <polyline points={line} fill='none' stroke={colors[0]} strokeWidth={2.5} strokeLinejoin='round' />
        )}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={xs[i]} cy={ys[i]} r={4} {...paint(1)} stroke={colors[1]} strokeWidth={2} />
            <text x={xs[i]} y={184} textAnchor='middle' fontSize={10} className={textClass}>
              {short(p.label)}
            </text>
          </g>
        ))}
      </>
    )
  } else {
    // pie / donut（MVP 之外的類型不會傳入）
    const total = points.reduce((s, p) => s + p.ratio, 0)
    const ri = type === 'donut' ? 40 : 0
    let angle = -Math.PI / 2
    body = (
      <>
        {points.map((p, i) => {
          const frac = p.ratio / total
          const start = angle
          angle += frac * 2 * Math.PI
          if (frac <= 0) return null
          return (
            <path
              key={i}
              d={slicePath(frac, start, angle, W / 2, H / 2, 80, ri)}
              fillRule='evenodd'
              {...paint(i)}
            />
          )
        })}
      </>
    )
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role='img' aria-label={label} className='h-auto w-full max-w-full'>
      {defs}
      {body}
    </svg>
  )
}

export default function SettingsStep(props: {
  suggestion: Suggestion
  settings: VisualSettings
  onChange: (s: VisualSettings) => void
  onBack: () => void
  onNext: () => void
}) {
  const { suggestion, settings, onChange, onBack, onNext } = props
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const palette = PALETTES.find(p => p.id === settings.palette) ?? PALETTES[0]
  const points = previewValues(suggestion.data)
  const isPie = settings.chartType === 'pie' || settings.chartType === 'donut'
  const ariaLabel = `${chartLabel(settings.chartType)}預覽，配色：${palette.label}`

  return (
    <main className='flex min-w-0 flex-col gap-gutter-lg'>
      <div className='flex flex-wrap items-center justify-between gap-gutter-sm'>
        <h2 className='font-headline text-headline-md text-light-on-surface'>視覺化設定</h2>
        <p className='rounded-full bg-mint-tint px-gutter-md py-gutter-xs text-label-sm text-light-on-secondary-container'>
          示範資料
        </p>
      </div>

      <div className='grid grid-cols-1 gap-gutter-lg lg:grid-cols-12'>
        <section aria-label='圖表設定選項' className='flex min-w-0 flex-col gap-gutter-lg lg:col-span-5'>
          <RadioGroup<ChartType>
            legend='圖表類型'
            name='chart-type'
            value={settings.chartType}
            options={mvpChartTypes()}
            onChange={v => onChange({ ...settings, chartType: v })}
          />
          <RadioGroup<ChartStyle>
            legend='風格'
            name='chart-style'
            value={settings.style}
            options={CHART_STYLES}
            onChange={v => onChange({ ...settings, style: v })}
          />
          <RadioGroup<PaletteId>
            legend='配色'
            name='chart-palette'
            value={settings.palette}
            options={PALETTES}
            onChange={v => onChange({ ...settings, palette: v })}
          />
        </section>

        <section aria-label='圖表預覽' className='grad-border-white flex min-w-0 flex-col gap-gutter-md rounded-xl p-gutter-md sm:p-gutter-xl lg:col-span-7'>
          <div className='flex flex-wrap items-center justify-between gap-gutter-sm'>
            <span className='min-w-0 break-words text-title-md text-light-on-surface'>{suggestion.title}</span>
            <span className='text-label-sm text-light-on-surface-variant'>示意預覽（示範資料）</span>
          </div>
          {points ? (
            <>
              <Chart
                type={settings.chartType}
                style={settings.style}
                colors={palette.colors}
                points={points}
                uid={uid}
                label={ariaLabel}
              />
              {isPie && (
                <ul className='flex flex-wrap gap-gutter-md text-label-sm text-light-on-surface-variant'>
                  {points.map((p, i) => (
                    <li key={i} className='flex min-w-0 items-center gap-gutter-xs'>
                      <span
                        aria-hidden='true'
                        className='h-3 w-3 shrink-0 rounded-sm'
                        style={{ backgroundColor: palette.colors[i % palette.colors.length] }}
                      />
                      <span className='break-words'>{p.label}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p role='status' className='rounded-md bg-light-surface-container-low px-gutter-md py-gutter-lg text-center text-label-lg text-light-on-surface-variant'>
              沒有可預覽的數據
            </p>
          )}
        </section>
      </div>

      <div className='flex flex-wrap items-center justify-between gap-gutter-md'>
        <button type='button' onClick={onBack} className={secondaryBtn}>
          上一步
        </button>
        <button type='button' onClick={onNext} className={primaryBtn}>
          下一步
        </button>
      </div>
    </main>
  )
}
