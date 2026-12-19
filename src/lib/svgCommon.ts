import type { ChartType } from './catalog'

export type SvgRow = { label: string; value: number }
export type SvgOptions = {
  colors: readonly string[]
  style: 'flat' | 'outline' | 'gradient'
  chartType?: ChartType // 省略時視為 'bar'
  idPrefix?: string // 漸層 id 前綴；同一頁嵌入多份 SVG 時由呼叫端傳入不同值，省略時用預設值
}

// 獨立 SVG 無法使用 CSS 變數，以下色值對應 src/app/globals.css 的設計參數，調整參數時需同步修改。
export const AXIS_COLOR = '#BAE6FD' // --color-light-outline-variant
export const TEXT_COLOR = '#334155' // --color-light-on-surface-variant
export const TITLE_COLOR = '#0F172A' // --color-light-on-surface
export const BG_COLOR = '#FFFFFF' // --color-light-surface
export const FALLBACK_COLOR = '#0EA5E9'
// 對應 --font-body 的系統字型堆疊，不載入外部字型。
export const FONT =
  'system-ui, -apple-system, Segoe UI, Noto Sans TC, PingFang TC, Microsoft JhengHei, sans-serif'

export const W = 640
export const H = 400
export const PLOT_LEFT = 48
export const PLOT_RIGHT = 616
export const PLOT_TOP = 88
export const PLOT_BOTTOM = 336
export const LABEL_MAX = 8
export const TITLE_MAX_CHARS = 40
export const UNIT_MAX_CHARS = 20

// 所有使用者文字（含屬性值）都經過此函式，一律當純文字。
export function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

// 控制字元在 XML 中不合法，換成空白。
export function clean(s: string): string {
  return Array.from(s)
    .map(ch => {
      const c = ch.codePointAt(0) ?? 0
      return c < 0x20 || c === 0x7f || c === 0xfffe || c === 0xffff ? ' ' : ch
    })
    .join('')
}

// 依字元（code point）截斷，發生在跳脫之前。
export function truncate(s: string, max: number): string {
  const chars = Array.from(clean(s))
  return chars.length > max ? chars.slice(0, max).join('') + '…' : chars.join('')
}

export function finite(n: number): number {
  return Number.isFinite(n) ? n : 0
}

export function fmt(n: number): string {
  return String(Math.round(n * 100) / 100)
}

export const DEFAULT_GRADIENT_PREFIX = 'svg-grad'

// 淨化漸層 id 前綴：只留 [A-Za-z0-9_-]，其餘換成 '-'；空字串退回預設值；首字元不是字母或底線時補 'g'，確保是合法的 XML id。
export function safeIdPrefix(s?: string): string {
  const t = (s ?? '').replace(/[^A-Za-z0-9_-]/g, '-')
  if (t === '') return DEFAULT_GRADIENT_PREFIX
  return /^[A-Za-z_]/.test(t) ? t : `g${t}`
}

export function gradientId(prefix: string | undefined, i: number): string {
  return `${safeIdPrefix(prefix)}-${i}`
}

// 單一長條的漸層定義。長條圖由上到下，橫條圖（horizontal）由左到右；使用預設的 objectBoundingBox，與畫面相同。
export function barGradientDef(id: string, from: string, to: string, horizontal: boolean): string {
  return (
    `<linearGradient id="${esc(id)}" x1="0" y1="0" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}">` +
    `<stop offset="0" stop-color="${esc(from)}"/>` +
    `<stop offset="1" stop-color="${esc(to)}"/>` +
    `</linearGradient>`
  )
}

// 折線描邊的橫向漸層。使用 userSpaceOnUse，座標由呼叫端傳入：所有點 Y 值相同時折線外框高度為 0，objectBoundingBox 會讓描邊消失。
export function lineGradientDef(id: string, from: string, to: string, x1: number, x2: number): string {
  return (
    `<linearGradient id="${esc(id)}" gradientUnits="userSpaceOnUse" x1="${fmt(finite(x1))}" y1="0" x2="${fmt(finite(x2))}" y2="0">` +
    `<stop offset="0" stop-color="${esc(from)}"/>` +
    `<stop offset="1" stop-color="${esc(to)}"/>` +
    `</linearGradient>`
  )
}

// 每個資料列一個漸層：從 colors[k] 到 colors[(k + 2) % len]，k = i % len（對照 ResultChart）。沒有資料列時回傳空字串。
export function barGradientDefs(
  count: number,
  colors: readonly string[],
  prefix: string | undefined,
  horizontal: boolean,
): string {
  if (count <= 0) return ''
  const list = colors.length > 0 ? colors : [FALLBACK_COLOR]
  const defs: string[] = []
  for (let i = 0; i < count; i++) {
    const k = i % list.length
    defs.push(barGradientDef(gradientId(prefix, i), list[k], list[(k + 2) % list.length], horizontal))
  }
  return `<defs>\n${defs.join('\n')}\n</defs>`
}
