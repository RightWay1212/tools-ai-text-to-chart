import type { ChartType } from './catalog'

export type SvgRow = { label: string; value: number }
export type SvgOptions = {
  colors: readonly string[]
  style: 'flat' | 'outline' | 'gradient'
  chartType?: ChartType // 省略時視為 'bar'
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
