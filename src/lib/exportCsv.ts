export type CsvRow = { label: string; value: number }

const BOM = '\uFEFF'
const EOL = '\r\n'
const FALLBACK_NAME = '圖表數據'
const NAME_MAX = 40
const UNSAFE_NAME_CHARS = '\\/:*?"<>|'

// 先加公式前綴，再依 CSV 規則跳脫（單引號會落在雙引號內側）。
function cell(text: string): string {
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

// title 目前不進入內容，簽章保留以便日後擴充。
export function buildCsv(_title: string, unit: string, rows: CsvRow[]): string {
  const header = [cell('項目'), cell(unit === '' ? '數值' : `數值（${unit}）`)].join(',')
  const lines = [header, ...rows.map(r => `${cell(r.label)},${String(r.value)}`)]
  return BOM + lines.join(EOL) + EOL
}

// 清理標題為安全的檔名（不含副檔名）；清理後為空時使用預設名稱。
export function safeBaseName(title: string): string {
  const cleaned = Array.from(title)
    .filter(ch => {
      const c = ch.codePointAt(0) ?? 0
      return c > 0x1f && c !== 0x7f && !UNSAFE_NAME_CHARS.includes(ch)
    })
    .join('')
    .trim()
  const cut = Array.from(cleaned).slice(0, NAME_MAX).join('').trim()
  const name = cut.replace(/[. ]+$/, '')
  return name === '' ? FALLBACK_NAME : name
}

export function csvFilename(title: string): string {
  return `${safeBaseName(title)}.csv`
}

export function svgFilename(title: string): string {
  return `${safeBaseName(title)}.svg`
}

export function pngFilename(title: string): string {
  return `${safeBaseName(title)}.png`
}
