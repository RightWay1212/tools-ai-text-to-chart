import { formatStat } from './stats'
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

// 橫條圖版面：左側標籤欄（右對齊於 LABEL_RIGHT），條從 BAR_X 起向右，右側預留數值文字空間。
const LABEL_RIGHT = 152 // 8 個全形字（12px）約 96px，起點約 56，不超出左邊界
const BAR_X = 160
const VALUE_GAP = 6
const VALUE_RESERVE = 96
const MAX_BAR_W = PLOT_RIGHT - BAR_X - VALUE_RESERVE

export function buildHbarSvg(
  title: string,
  unit: string,
  rows: SvgRow[],
  options: SvgOptions,
): string {
  const colors = options.colors.length > 0 ? options.colors : [FALLBACK_COLOR]
  const values = rows.map(r => finite(r.value))
  const max = values.reduce((m, v) => Math.max(m, v), 0)
  const plotH = PLOT_BOTTOM - PLOT_TOP
  const slot = rows.length > 0 ? plotH / rows.length : 0
  const barH = slot * 0.6

  const parts: string[] = []
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${FONT}">`,
  )
  parts.push(`<title>${esc(truncate(title, TITLE_MAX_CHARS))}</title>`)
  if (options.style === 'gradient') {
    const defs = barGradientDefs(rows.length, colors, options.idPrefix, true)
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
    `<line x1="${BAR_X}" y1="${PLOT_TOP}" x2="${BAR_X}" y2="${PLOT_BOTTOM}" stroke="${AXIS_COLOR}" stroke-width="1"/>`,
  )

  rows.forEach((row, i) => {
    const v = values[i]
    const w = max > 0 && v > 0 ? (v / max) * MAX_BAR_W : 0
    const cy = PLOT_TOP + slot * i + slot / 2
    const y = cy - barH / 2
    const color = esc(colors[i % colors.length])
    const paint =
      options.style === 'outline'
        ? `fill="none" stroke="${color}" stroke-width="2"`
        : options.style === 'gradient'
          ? `fill="url(#${gradientId(options.idPrefix, i)})"`
          : `fill="${color}"`
    parts.push(
      `<rect class="bar" x="${BAR_X}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(barH)}" rx="4" ${paint}/>`,
    )
    parts.push(
      `<text class="label" x="${LABEL_RIGHT}" y="${fmt(cy + 4)}" font-size="12" text-anchor="end" fill="${TEXT_COLOR}">${esc(truncate(row.label, LABEL_MAX))}</text>`,
    )
    parts.push(
      `<text class="value" x="${fmt(BAR_X + w + VALUE_GAP)}" y="${fmt(cy + 4)}" font-size="12" fill="${TEXT_COLOR}">${esc(clean(formatStat(v) + unit))}</text>`,
    )
  })

  parts.push('</svg>')
  return parts.join('\n')
}
