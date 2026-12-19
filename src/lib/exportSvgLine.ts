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
  barGradientDef,
  clean,
  esc,
  finite,
  fmt,
  gradientId,
  lineGradientDef,
  safeIdPrefix,
  truncate,
  type SvgOptions,
  type SvgRow,
} from './svgCommon'

// 折線圖與面積圖（chartType 為 'area' 時多畫折線下方的填色區域）。
// 資料點採欄位置中，與長條圖版面一致，單列時不會除以 0。
// gradient 風格：折線描邊為橫向漸層 colors[0] → colors[1 % n]；面積填色為垂直漸層 colors[0] → colors[2 % n]（對照 ResultChart）。
export function buildLineSvg(
  title: string,
  unit: string,
  rows: SvgRow[],
  options: SvgOptions,
): string {
  const list = options.colors.length > 0 ? options.colors : [FALLBACK_COLOR]
  const color = esc(list[0])
  const values = rows.map(r => finite(r.value))
  const max = values.reduce((m, v) => Math.max(m, v), 0)
  const plotH = PLOT_BOTTOM - PLOT_TOP
  const n = rows.length
  const slot = n > 0 ? (PLOT_RIGHT - PLOT_LEFT) / n : 0
  const outline = options.style === 'outline'
  const isArea = options.chartType === 'area'
  const useGradient = options.style === 'gradient' && n >= 2
  const lineGradId = `${safeIdPrefix(options.idPrefix)}-line`
  const areaGradId = gradientId(options.idPrefix, 0)
  const pts = values.map((v, i) => ({
    x: PLOT_LEFT + slot * (i + 0.5),
    y: max > 0 && v > 0 ? PLOT_BOTTOM - (v / max) * plotH : PLOT_BOTTOM,
  }))
  const toStr = (list: { x: number; y: number }[]) =>
    list.map(p => `${fmt(p.x)},${fmt(p.y)}`).join(' ')

  const parts: string[] = []
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${FONT}">`,
  )
  parts.push(`<title>${esc(truncate(title, TITLE_MAX_CHARS))}</title>`)
  if (useGradient) {
    const def = isArea
      ? barGradientDef(areaGradId, list[0], list[2 % list.length], false)
      : lineGradientDef(lineGradId, list[0], list[1 % list.length], PLOT_LEFT, PLOT_RIGHT)
    parts.push(`<defs>\n${def}\n</defs>`)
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

  if (n >= 2) {
    if (isArea && !outline) {
      const first = pts[0]
      const last = pts[n - 1]
      const closed = [...pts, { x: last.x, y: PLOT_BOTTOM }, { x: first.x, y: PLOT_BOTTOM }]
      const areaPaint = useGradient
        ? `fill="url(#${areaGradId})" fill-opacity="0.8"`
        : `fill="${color}" fill-opacity="0.2"`
      parts.push(`<polygon class="area" points="${toStr(closed)}" ${areaPaint}/>`)
    }
    const stroke = useGradient && !isArea ? `url(#${lineGradId})` : color
    parts.push(
      `<polyline class="line" points="${toStr(pts)}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`,
    )
  }

  const pointPaint = outline
    ? `fill="${BG_COLOR}" stroke="${color}" stroke-width="2"`
    : `fill="${color}"` // flat 與 gradient：點維持 colors[0] 單色（與畫面相同）

  rows.forEach((row, i) => {
    const p = pts[i]
    parts.push(`<circle class="point" cx="${fmt(p.x)}" cy="${fmt(p.y)}" r="4" ${pointPaint}/>`)
    parts.push(
      `<text x="${fmt(p.x)}" y="${fmt(p.y - 8)}" font-size="12" text-anchor="middle" fill="${TEXT_COLOR}">${esc(clean(formatStat(values[i]) + unit))}</text>`,
    )
    parts.push(
      `<text x="${fmt(p.x)}" y="${PLOT_BOTTOM + 20}" font-size="12" text-anchor="middle" fill="${TEXT_COLOR}">${esc(truncate(row.label, LABEL_MAX))}</text>`,
    )
  })

  parts.push('</svg>')
  return parts.join('\n')
}
