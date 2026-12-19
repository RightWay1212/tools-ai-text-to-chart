import { formatStat } from './stats'
import { pieData } from './pieData'
import {
  BG_COLOR,
  FALLBACK_COLOR,
  FONT,
  H,
  LABEL_MAX,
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

// 圓餅與環圈的 SVG：畫布固定 640x400（PNG 以固定尺寸點陣化，增高會變形）。
const CX = 190
const CY = 212
const R = 110
const INNER = 60
const LEGEND_X = 380
const TEXT_X = 400
const LEGEND_TOP = 100
const LEGEND_SPAN = 236
const ROW_MAX = 20

// 角度從 12 點鐘方向起算、順時鐘。
function point(r: number, deg: number): string {
  const rad = (deg * Math.PI) / 180
  return `${fmt(CX + r * Math.sin(rad))} ${fmt(CY - r * Math.cos(rad))}`
}

// 以兩段半圓弧組成的同心圓子路徑，供 evenodd 填色的單一扇形環圈使用。
function ring(r: number): string {
  return `M ${fmt(CX - r)} ${CY} A ${r} ${r} 0 1 0 ${fmt(CX + r)} ${CY} A ${r} ${r} 0 1 0 ${fmt(CX - r)} ${CY} Z`
}

// chartType 為 'donut' 時輸出環圈，其餘輸出圓餅。只畫有限的正值，其餘列略過。
export function buildPieSvg(title: string, unit: string, rows: SvgRow[], options: SvgOptions): string {
  const colors = options.colors.length > 0 ? options.colors : [FALLBACK_COLOR]
  const donut = options.chartType === 'donut'
  const outline = options.style === 'outline'
  const slices = pieData(rows.map(r => ({ label: r.label, value: finite(r.value) }))).slices
  const n = slices.length
  const gradient = options.style === 'gradient' && n > 0
  // 先除以最大值再加總，避免極大數值相加溢位成 Infinity。
  const maxV = slices.reduce((m, s) => Math.max(m, s.value), 0)
  const weights = slices.map(s => s.value / maxV)
  const totalW = weights.reduce((a, b) => a + b, 0)

  const parts: string[] = []
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${FONT}">`,
  )
  parts.push(`<title>${esc(truncate(title, TITLE_MAX_CHARS))}</title>`)
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${BG_COLOR}"/>`)
  // gradient 風格：每個扇形一個垂直漸層，扇形與圖例色塊共用同一個 id。
  if (gradient) parts.push(barGradientDefs(n, colors, options.idPrefix, false))
  parts.push(
    `<text x="48" y="32" font-size="20" font-weight="600" fill="${TITLE_COLOR}">${esc(truncate(title, TITLE_MAX_CHARS))}</text>`,
  )
  if (unit !== '') {
    parts.push(
      `<text x="48" y="56" font-size="12" fill="${TEXT_COLOR}">${esc(truncate(unit, UNIT_MAX_CHARS))}</text>`,
    )
  }

  const colorAt = (i: number) =>
    gradient ? `url(#${gradientId(options.idPrefix, i)})` : esc(colors[i % colors.length])

  if (n === 1) {
    const color = colorAt(0)
    if (!donut) {
      const paint = outline ? `fill="none" stroke="${color}" stroke-width="2"` : `fill="${color}"`
      parts.push(`<circle class="slice" cx="${CX}" cy="${CY}" r="${R}" ${paint}/>`)
    } else if (outline) {
      parts.push(
        `<circle class="slice" cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="${color}" stroke-width="2"/>`,
      )
      parts.push(
        `<circle class="slice-inner" cx="${CX}" cy="${CY}" r="${INNER}" fill="none" stroke="${color}" stroke-width="2"/>`,
      )
    } else if (gradient) {
      // 漸層無法套在粗 stroke 上，改用 evenodd 的外圓加內圓路徑填色。
      parts.push(
        `<path class="slice" d="${ring(R)} ${ring(INNER)}" fill-rule="evenodd" fill="${color}"/>`,
      )
    } else {
      parts.push(
        `<circle class="slice" cx="${CX}" cy="${CY}" r="${fmt((R + INNER) / 2)}" fill="none" stroke="${color}" stroke-width="${R - INNER}"/>`,
      )
    }
  } else if (n > 1) {
    let cum = 0
    slices.forEach((_, i) => {
      const start = (cum / totalW) * 360
      cum += weights[i]
      const end = i === n - 1 ? 360 : (cum / totalW) * 360
      const large = end - start > 180 ? 1 : 0
      const color = colorAt(i)
      const paint = outline
        ? `fill="none" stroke="${color}" stroke-width="2"`
        : `fill="${color}" stroke="${BG_COLOR}" stroke-width="2"` // flat 為單色，gradient 為 url(#id)
      const d = donut
        ? `M ${point(R, start)} A ${R} ${R} 0 ${large} 1 ${point(R, end)} L ${point(INNER, end)} A ${INNER} ${INNER} 0 ${large} 0 ${point(INNER, start)} Z`
        : `M ${CX} ${CY} L ${point(R, start)} A ${R} ${R} 0 ${large} 1 ${point(R, end)} Z`
      parts.push(`<path class="slice" d="${d}" ${paint}/>`)
    })
  }

  if (n > 0) {
    const gap = Math.min(ROW_MAX, LEGEND_SPAN / n)
    slices.forEach((s, i) => {
      const top = LEGEND_TOP + i * gap
      const color = colorAt(i)
      const paint = outline ? `fill="none" stroke="${color}" stroke-width="2"` : `fill="${color}"`
      parts.push(
        `<rect class="swatch" x="${LEGEND_X}" y="${fmt(top)}" width="12" height="12" rx="2" ${paint}/>`,
      )
      parts.push(
        `<text x="${TEXT_X}" y="${fmt(top + 10)}" font-size="12" fill="${TEXT_COLOR}">${esc(truncate(s.label, LABEL_MAX))}  ${esc(clean(formatStat(s.value) + unit))}</text>`,
      )
    })
  }

  parts.push('</svg>')
  return parts.join('\n')
}
