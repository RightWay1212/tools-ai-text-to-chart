import { formatStat } from './stats'
import { buildHbarSvg } from './exportSvgHbar'
import { buildLineSvg } from './exportSvgLine'
import { buildPieSvg } from './exportSvgPie'
import {
  AXIS_COLOR,
  BG_COLOR,
  FALLBACK_COLOR,
  FONT,
  H,
  LABEL_MAX,
  PLOT_BOTTOM,
  PLOT_LEFT,
  PLOT_RIGHT,
  PLOT_TOP,
  TEXT_COLOR,
  TITLE_COLOR,
  TITLE_MAX_CHARS,
  UNIT_MAX_CHARS,
  W,
  barGradientDefs,
  clean,
  esc,
  finite,
  fmt,
  gradientId,
  truncate,
  type SvgOptions,
  type SvgRow,
} from './svgCommon'

export type { SvgOptions, SvgRow }

// chartType 為 'hbar' 輸出橫條圖，'line' 與 'area' 輸出折線與面積，'pie' 與 'donut' 輸出圓餅與環圈；其他（含省略）維持原本的長條圖。
export function buildSvg(title: string, unit: string, rows: SvgRow[], options: SvgOptions): string {
  if (options.chartType === 'hbar') return buildHbarSvg(title, unit, rows, options)
  if (options.chartType === 'line' || options.chartType === 'area') {
    return buildLineSvg(title, unit, rows, options)
  }
  if (options.chartType === 'pie' || options.chartType === 'donut') {
    return buildPieSvg(title, unit, rows, options)
  }

  const colors = options.colors.length > 0 ? options.colors : [FALLBACK_COLOR]
  const values = rows.map(r => finite(r.value))
  const max = values.reduce((m, v) => Math.max(m, v), 0)
  const plotH = PLOT_BOTTOM - PLOT_TOP
  const slot = rows.length > 0 ? (PLOT_RIGHT - PLOT_LEFT) / rows.length : 0
  const barW = slot * 0.6

  const parts: string[] = []
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${FONT}">`,
  )
  parts.push(`<title>${esc(truncate(title, TITLE_MAX_CHARS))}</title>`)
  if (options.style === 'gradient') {
    const defs = barGradientDefs(rows.length, colors, options.idPrefix, false)
    if (defs !== '') parts.push(defs)
  }
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${BG_COLOR}"/>`)
  parts.push(
    `<text x="${PLOT_LEFT}" y="32" font-size="20" font-weight="600" fill="${TITLE_COLOR}">${esc(truncate(title, TITLE_MAX_CHARS))}</text>`,
  )
  if (unit !== '') {
    parts.push(
      `<text x="${PLOT_LEFT}" y="56" font-size="12" fill="${TEXT_COLOR}">${esc(truncate(unit, UNIT_MAX_CHARS))}</text>`,
    )
  }
  parts.push(
    `<line x1="${PLOT_LEFT}" y1="${PLOT_BOTTOM}" x2="${PLOT_RIGHT}" y2="${PLOT_BOTTOM}" stroke="${AXIS_COLOR}" stroke-width="1"/>`,
  )

  rows.forEach((row, i) => {
    const v = values[i]
    const h = max > 0 && v > 0 ? (v / max) * plotH : 0
    const x = PLOT_LEFT + slot * i + (slot - barW) / 2
    const y = PLOT_BOTTOM - h
    const color = esc(colors[i % colors.length])
    const paint =
      options.style === 'outline'
        ? `fill="none" stroke="${color}" stroke-width="2"`
        : options.style === 'gradient'
          ? `fill="url(#${gradientId(options.idPrefix, i)})"`
          : `fill="${color}"`
    parts.push(
      `<rect class="bar" x="${fmt(x)}" y="${fmt(y)}" width="${fmt(barW)}" height="${fmt(h)}" rx="4" ${paint}/>`,
    )
    const cx = fmt(x + barW / 2)
    parts.push(
      `<text x="${cx}" y="${fmt(y - 6)}" font-size="12" text-anchor="middle" fill="${TEXT_COLOR}">${esc(clean(formatStat(v) + unit))}</text>`,
    )
    parts.push(
      `<text x="${cx}" y="${PLOT_BOTTOM + 20}" font-size="12" text-anchor="middle" fill="${TEXT_COLOR}">${esc(truncate(row.label, LABEL_MAX))}</text>`,
    )
  })

  parts.push('</svg>')
  return parts.join('\n')
}
