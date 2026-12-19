export type CopyErrorCode =
  | 'empty'
  | 'insecure'
  | 'no-clipboard'
  | 'no-item'
  | 'no-png-type'
  | 'denied'
  | 'convert'
  | 'unknown'

export interface ClipboardEnv {
  isSecureContext?: boolean
  clipboard?: { write?(items: unknown[]): Promise<void> }
  ClipboardItem?: new (items: Record<string, Blob | Promise<Blob>>) => unknown
}

export type CopyResult =
  | { ok: true }
  | { ok: false; code: CopyErrorCode; detail?: string; cause?: unknown }

// 回傳第一個不符條件的錯誤碼；全部符合回傳 null。isSecureContext 為 undefined 視為未知，不擋。
export function checkClipboardSupport(env: ClipboardEnv): CopyErrorCode | null {
  if (env.isSecureContext === false) return 'insecure'
  if (!env.clipboard || typeof env.clipboard.write !== 'function') return 'no-clipboard'
  if (typeof env.ClipboardItem !== 'function') return 'no-item'
  return null
}

// 只讀 name 與 message，不依賴 DOMException 全域。
export function classifyCopyError(e: unknown): { code: CopyErrorCode; detail?: string } {
  const name =
    typeof e === 'object' && e !== null ? (e as { name?: unknown }).name : undefined
  if (name === 'NotAllowedError' || name === 'SecurityError') return { code: 'denied' }
  if (name === 'NotSupportedError') return { code: 'no-png-type' }
  if (e instanceof Error) return { code: 'unknown', detail: e.message }
  return { code: 'unknown' }
}

const PREFIX = '複製圖片失敗：'

export function copyErrorMessage(code: CopyErrorCode, detail?: string): string {
  switch (code) {
    case 'empty':
      return PREFIX + '沒有可複製的數據'
    case 'insecure':
      return PREFIX + '需要在安全連線（HTTPS 或 localhost）下才能複製圖片'
    case 'no-clipboard':
      return PREFIX + '瀏覽器不支援剪貼簿寫入'
    case 'no-item':
      return PREFIX + '瀏覽器不支援複製圖片（缺少 ClipboardItem）'
    case 'no-png-type':
      return PREFIX + '瀏覽器不支援以 PNG 格式寫入剪貼簿'
    case 'denied':
      return PREFIX + '沒有剪貼簿寫入權限，請允許權限後再試'
    case 'convert':
      return PREFIX + '無法產生 PNG 圖片'
    default:
      return PREFIX + '未知原因' + (detail ? `（${detail}）` : '')
  }
}

// 必須在使用者手勢的同步堆疊內呼叫（函式在第一個 await 之前就已呼叫 clipboard.write）。
export async function copyPngToClipboard(
  env: ClipboardEnv,
  blob: Promise<Blob>,
): Promise<CopyResult> {
  const unsupported = checkClipboardSupport(env)
  if (unsupported) {
    // blob 可能仍在執行，避免未處理的 rejection。
    blob.catch(() => {})
    return { ok: false, code: unsupported }
  }

  let hasConvertError = false
  let convertError: unknown
  const tracked = blob.catch((e: unknown) => {
    hasConvertError = true
    convertError = e
    throw e
  })
  // write 若未消費 tracked（例如同步丟出例外），避免未處理的 rejection。
  tracked.catch(() => {})

  try {
    const Item = env.ClipboardItem as NonNullable<ClipboardEnv['ClipboardItem']>
    const item = new Item({ 'image/png': tracked })
    const clipboard = env.clipboard as NonNullable<ClipboardEnv['clipboard']>
    await (clipboard.write as (items: unknown[]) => Promise<void>).call(clipboard, [item])
    return { ok: true }
  } catch (e) {
    if (hasConvertError) return { ok: false, code: 'convert', cause: convertError }
    const { code, detail } = classifyCopyError(e)
    return { ok: false, code, detail, cause: e }
  }
}
