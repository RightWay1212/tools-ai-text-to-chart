import { formatStat } from './stats'

export type SvgRow = { label: string; value: number }
export type SvgOptions = {
  colors: readonly string[]
  style: 'flat' | 'outline' | 'gradient'
}

// 獨立 SVG 無法使用 CSS 變數，以下色值對應 src/app/globals.css 的設計參數，調整參數時需同步修改。
const AXIS_COLOR = '#BAE6FD' // --color-light-outline-variant
const TEXT_COLOR = '#334155' // --color-light-on-surface-variant
const TITLE_COLOR = '#0F172A' // --color-light-on-surface
const BG_COLOR = '#FFFFFF' // --color-light-surface
const FALLBACK_COLOR = '#0EA5E9'
// 對應 --font-body 的系統字型堆疊，不載入外部字型。
const FONT = 'system-ui, -apple-system, Segoe UI, Noto Sans TC, PingFang TC, Microsoft JhengHei, sans-serif'

const W = 640
const H = 400
const PLOT_LEFT = 48
const PLOT_RIGHT = 616
const PLOT_TOP = 88
const PLOT_BOTTOM = 336
const LABEL_MAX = 8
const TITLE_MAX_CHARS = 40
const UNIT_MAX_CHARS = 20

// 所有使用者文字（含屬性值）都經過此函式，一律當純文字。
function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

// 控制字元在 XML 中不合法，換成空白。
function clean(s: string): string {
  return Array.from(s)
    .map(ch => {
      const c = ch.codePointAt(0) ?? 0
      return c < 0x20 || c === 0x7f || c === 0xfffe || c === 0xffff ? ' ' : ch
    })
    .join('')
}

// 依字元（code point）截斷，發生在跳脫之前。
function truncate(s: string, max: number): string {
  const chars = Array.from(clean(s))
  return chars.length > max ? chars.slice(0, max).join('') + '…' : chars.join('')
}

function finite(n: number): number {
  return Number.isFinite(n) ? n : 0
}

function fmt(n: number): string {
  return String(Math.round(n * 100) / 100)
}

export function buildSvg(title: string, unit: string, rows: SvgRow[], options: SvgOptions): string {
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
        : `fill="${color}"` // flat 與 gradient（退化為單色）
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
