'use client'

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ChartStyle } from '@/lib/catalog'
import type { ResultChartKind } from '@/lib/chartSupport'
import { formatStat } from '@/lib/stats'

const AXIS_COLOR = 'var(--color-light-outline-variant)'
const TEXT_COLOR = 'var(--color-light-on-surface-variant)'
const WHITE = 'var(--color-light-surface)'
const TICK = { fill: TEXT_COLOR, fontSize: 12 }
const HBAR_LABEL_MAX = 8

// 數值軸一律涵蓋 0，負值照實顯示。
const zeroDomain: [(n: number) => number, (n: number) => number] = [
  n => Math.min(0, n),
  n => Math.max(0, n),
]

const truncate = (s: string, max: number): string => {
  const chars = Array.from(s)
  return chars.length > max ? chars.slice(0, max).join('') + '…' : s
}

export type ResultChartProps = {
  kind: ResultChartKind
  data: Array<{ label: string; value: number }>
  unit: string
  colors: readonly string[]
  style: ChartStyle
  uid: string
}

export default function ResultChart({ kind, data, unit, colors, style, uid }: ResultChartProps) {
  const fmtTick = (v: unknown) => formatStat(Number(v))
  const tooltip = <Tooltip formatter={v => formatStat(Number(v)) + unit} />
  const margin = { top: 8, right: 8, bottom: 8, left: 0 }

  // 長條與橫條的漸層：長條由上到下，橫條由左到右。
  const barGradients = (horizontal: boolean) =>
    colors.map((c, k) => (
      <linearGradient
        key={k}
        id={`${uid}-g${k}`}
        x1='0'
        y1='0'
        x2={horizontal ? '1' : '0'}
        y2={horizontal ? '0' : '1'}
      >
        <stop offset='0' stopColor={c} />
        <stop offset='1' stopColor={colors[(k + 2) % colors.length]} />
      </linearGradient>
    ))

  const fillFor = (i: number): string => {
    const k = i % colors.length
    if (style === 'flat') return colors[k]
    if (style === 'outline') return 'none'
    return `url(#${uid}-g${k})`
  }
  const strokeFor = (i: number): string | undefined =>
    style === 'outline' ? colors[i % colors.length] : undefined

  const cells = data.map((_, i) => <Cell key={i} fill={fillFor(i)} stroke={strokeFor(i)} />)

  let chart
  if (kind === 'hbar') {
    chart = (
      <BarChart data={data} layout='vertical' margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
        <defs>{barGradients(true)}</defs>
        <XAxis
          type='number'
          stroke={AXIS_COLOR}
          tick={TICK}
          domain={zeroDomain}
          tickFormatter={fmtTick}
        />
        <YAxis
          type='category'
          dataKey='label'
          width={84}
          stroke={AXIS_COLOR}
          tick={TICK}
          interval={0}
          tickFormatter={(v: unknown) => truncate(String(v), HBAR_LABEL_MAX)}
        />
        {tooltip}
        <Bar dataKey='value' radius={[0, 4, 4, 0]} strokeWidth={2}>
          {cells}
        </Bar>
      </BarChart>
    )
  } else if (kind === 'line') {
    const lineStroke = style === 'gradient' ? `url(#${uid}-lg)` : colors[0]
    const dotFill = style === 'outline' ? WHITE : colors[0]
    chart = (
      <LineChart data={data} margin={margin}>
        <defs>
          {/* userSpaceOnUse：所有點 Y 值相同（線高度為 0）時漸層仍會顯示 */}
          <linearGradient id={`${uid}-lg`} gradientUnits='userSpaceOnUse' x1='0%' y1='0' x2='100%' y2='0'>
            <stop offset='0' stopColor={colors[0]} />
            <stop offset='1' stopColor={colors[1 % colors.length]} />
          </linearGradient>
        </defs>
        <XAxis dataKey='label' stroke={AXIS_COLOR} tick={TICK} />
        <YAxis stroke={AXIS_COLOR} tick={TICK} domain={zeroDomain} tickFormatter={fmtTick} />
        {tooltip}
        <Line
          type='monotone'
          dataKey='value'
          stroke={lineStroke}
          strokeWidth={2}
          dot={{ r: 4, fill: dotFill, stroke: colors[0], strokeWidth: 2 }}
          activeDot={{ r: 6, fill: dotFill, stroke: colors[0], strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </LineChart>
    )
  } else if (kind === 'area') {
    const fill =
      style === 'flat' ? colors[0] : style === 'outline' ? 'none' : `url(#${uid}-g0)`
    // 單一數據點時面積無法成形，改以明顯的點標示。
    const dot =
      data.length === 1
        ? { r: 5, fill: style === 'outline' ? WHITE : colors[0], stroke: colors[0], strokeWidth: 2 }
        : false
    chart = (
      <AreaChart data={data} margin={margin}>
        <defs>{barGradients(false)}</defs>
        <XAxis dataKey='label' stroke={AXIS_COLOR} tick={TICK} />
        <YAxis stroke={AXIS_COLOR} tick={TICK} domain={zeroDomain} tickFormatter={fmtTick} />
        {tooltip}
        <Area
          type='monotone'
          dataKey='value'
          stroke={colors[0]}
          strokeWidth={2}
          fill={fill}
          fillOpacity={style === 'flat' ? 0.3 : 0.8}
          dot={dot}
          isAnimationActive={false}
        />
      </AreaChart>
    )
  } else {
    chart = (
      <BarChart data={data} margin={margin}>
        <defs>{barGradients(false)}</defs>
        <XAxis dataKey='label' stroke={AXIS_COLOR} tick={TICK} />
        <YAxis stroke={AXIS_COLOR} tick={TICK} domain={zeroDomain} tickFormatter={fmtTick} />
        {tooltip}
        <Bar dataKey='value' radius={[4, 4, 0, 0]} strokeWidth={2}>
          {cells}
        </Bar>
      </BarChart>
    )
  }

  return (
    <ResponsiveContainer width='100%' height='100%'>
      {chart}
    </ResponsiveContainer>
  )
}
