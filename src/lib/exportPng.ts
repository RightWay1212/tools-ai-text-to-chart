export type PngErrorCode =
  | 'empty'
  | 'no-canvas'
  | 'no-to-blob'
  | 'no-url'
  | 'image-load'
  | 'blob-null'
  | 'unknown'

export const PNG_SCALE = 2
export const PNG_MAX_SIDE = 4096

const BASE_W = 640
const BASE_H = 400

const isPositive = (n: number): boolean => Number.isFinite(n) && n > 0

// 寬高各乘以倍率後四捨五入；任一邊超過上限時等比縮小。輸入無效時退回預設值。
export function pngSize(
  width: number,
  height: number,
  scale: number = PNG_SCALE,
  maxSide: number = PNG_MAX_SIDE,
): { width: number; height: number } {
  const s = isPositive(scale) ? scale : PNG_SCALE
  const limit = isPositive(maxSide) ? maxSide : PNG_MAX_SIDE
  const ok = isPositive(width) && isPositive(height)
  const w = (ok ? width : BASE_W) * s
  const h = (ok ? height : BASE_H) * s
  const f = Math.max(w, h) > limit ? limit / Math.max(w, h) : 1
  return {
    width: Math.max(1, Math.round(w * f)),
    height: Math.max(1, Math.round(h * f)),
  }
}

const PREFIX = 'PNG 匯出失敗：'

export function pngErrorMessage(code: PngErrorCode, detail?: string): string {
  switch (code) {
    case 'empty':
      return PREFIX + '沒有可匯出的數據'
    case 'no-canvas':
      return PREFIX + '瀏覽器不支援 canvas'
    case 'no-to-blob':
      return PREFIX + '瀏覽器不支援 canvas.toBlob'
    case 'no-url':
      return '瀏覽器不支援下載'
    case 'image-load':
      return PREFIX + '圖表圖片載入失敗'
    case 'blob-null':
      return PREFIX + '無法產生 PNG 檔案'
    default:
      return PREFIX + '未知原因' + (detail ? `（${detail}）` : '')
  }
}
