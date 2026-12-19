import { describe, expect, it, vi } from 'vitest'
import {
  checkClipboardSupport,
  classifyCopyError,
  copyErrorMessage,
  copyPngToClipboard,
  type ClipboardEnv,
  type CopyErrorCode,
} from '../src/lib/copyImage'

class FakeItem {
  items: Record<string, Blob | Promise<Blob>>
  constructor(items: Record<string, Blob | Promise<Blob>>) {
    this.items = items
  }
}

const named = (name: string, message = 'x') => Object.assign(new Error(message), { name })

const fullEnv = (write: (items: unknown[]) => Promise<void> = async () => {}): ClipboardEnv => ({
  isSecureContext: true,
  clipboard: { write },
  ClipboardItem: FakeItem,
})

describe('checkClipboardSupport', () => {
  it('完整環境回傳 null', () => {
    expect(checkClipboardSupport(fullEnv())).toBeNull()
  })
  it('isSecureContext 為 undefined 時不擋', () => {
    expect(checkClipboardSupport({ ...fullEnv(), isSecureContext: undefined })).toBeNull()
  })
  it('isSecureContext 為 false 優先於其他缺項', () => {
    expect(checkClipboardSupport({ isSecureContext: false })).toBe('insecure')
  })
  it('缺 clipboard', () => {
    expect(checkClipboardSupport({ ...fullEnv(), clipboard: undefined })).toBe('no-clipboard')
  })
  it('clipboard 沒有 write', () => {
    expect(checkClipboardSupport({ ...fullEnv(), clipboard: {} })).toBe('no-clipboard')
  })
  it('缺 ClipboardItem', () => {
    expect(checkClipboardSupport({ ...fullEnv(), ClipboardItem: undefined })).toBe('no-item')
  })
})

describe('classifyCopyError', () => {
  it('NotAllowedError 與 SecurityError 為 denied', () => {
    expect(classifyCopyError({ name: 'NotAllowedError' }).code).toBe('denied')
    expect(classifyCopyError(named('SecurityError')).code).toBe('denied')
  })
  it('NotSupportedError 為 no-png-type', () => {
    expect(classifyCopyError(named('NotSupportedError')).code).toBe('no-png-type')
  })
  it('其他 Error 為 unknown 並帶 detail', () => {
    expect(classifyCopyError(new Error('boom'))).toEqual({ code: 'unknown', detail: 'boom' })
  })
  it('非 Error 值為 unknown 且不拋錯', () => {
    expect(classifyCopyError('oops')).toEqual({ code: 'unknown' })
    expect(classifyCopyError(undefined)).toEqual({ code: 'unknown' })
    expect(classifyCopyError(null)).toEqual({ code: 'unknown' })
  })
})

describe('copyErrorMessage', () => {
  const codes: CopyErrorCode[] = [
    'empty',
    'insecure',
    'no-clipboard',
    'no-item',
    'no-png-type',
    'denied',
    'convert',
    'unknown',
  ]
  it('各訊息非空、互不相同、帶統一前綴', () => {
    const msgs = codes.map(c => copyErrorMessage(c))
    for (const m of msgs) expect(m.startsWith('複製圖片失敗：')).toBe(true)
    expect(new Set(msgs).size).toBe(codes.length)
  })
  it('unknown 附上 detail', () => {
    expect(copyErrorMessage('unknown', 'boom')).toContain('boom')
  })
})

describe('copyPngToClipboard', () => {
  it('成功路徑', async () => {
    const write = vi.fn(async (_items: unknown[]) => {})
    const blob = new Blob(['png'], { type: 'image/png' })
    const res = await copyPngToClipboard(fullEnv(write), Promise.resolve(blob))
    expect(res).toEqual({ ok: true })
    expect(write).toHaveBeenCalledTimes(1)
    const items = write.mock.calls[0][0]
    expect(items).toHaveLength(1)
    const item = items[0] as FakeItem
    expect(Object.keys(item.items)).toEqual(['image/png'])
    await expect(item.items['image/png']).resolves.toBe(blob)
  })

  it('write 在第一個 await 之前同步呼叫', () => {
    const write = vi.fn(async (_items: unknown[]) => {})
    void copyPngToClipboard(fullEnv(write), Promise.resolve(new Blob(['x'])))
    expect(write).toHaveBeenCalledTimes(1)
  })

  it('不支援時回傳對應錯誤碼、不呼叫 write、不產生未處理 rejection', async () => {
    const onUnhandled = vi.fn()
    process.on('unhandledRejection', onUnhandled)
    try {
      const write = vi.fn(async (_items: unknown[]) => {})
      const r1 = await copyPngToClipboard(
        { ...fullEnv(write), clipboard: undefined },
        Promise.reject(new Error('x')),
      )
      expect(r1).toMatchObject({ ok: false, code: 'no-clipboard' })
      const r2 = await copyPngToClipboard(
        { ...fullEnv(write), ClipboardItem: undefined },
        Promise.reject(new Error('y')),
      )
      expect(r2).toMatchObject({ ok: false, code: 'no-item' })
      expect(write).not.toHaveBeenCalled()
      await new Promise(resolve => setTimeout(resolve, 10))
      expect(onUnhandled).not.toHaveBeenCalled()
    } finally {
      process.off('unhandledRejection', onUnhandled)
    }
  })

  it('權限被拒為 denied', async () => {
    const env = fullEnv(async () => {
      throw named('NotAllowedError')
    })
    const res = await copyPngToClipboard(env, Promise.resolve(new Blob(['x'])))
    expect(res).toMatchObject({ ok: false, code: 'denied' })
  })

  it('轉檔失敗（write 轉拋同一個錯誤）為 convert', async () => {
    const err = new Error('raster')
    const env = fullEnv(async items => {
      await (items[0] as FakeItem).items['image/png']
    })
    const res = await copyPngToClipboard(env, Promise.reject(err))
    expect(res).toMatchObject({ ok: false, code: 'convert' })
    expect(res.ok === false && res.cause).toBe(err)
  })

  it('轉檔失敗被包成別種錯誤仍為 convert', async () => {
    const err = new Error('raster')
    const env = fullEnv(async items => {
      try {
        await (items[0] as FakeItem).items['image/png']
      } catch {
        throw named('NotAllowedError', 'wrapped')
      }
    })
    const res = await copyPngToClipboard(env, Promise.reject(err))
    expect(res).toMatchObject({ ok: false, code: 'convert' })
    expect(res.ok === false && res.cause).toBe(err)
  })

  it('ClipboardItem 建構子同步丟出例外時不拋出', async () => {
    class Throwing {
      constructor() {
        throw new Error('ctor')
      }
    }
    const res = await copyPngToClipboard(
      { ...fullEnv(), ClipboardItem: Throwing as unknown as ClipboardEnv['ClipboardItem'] },
      Promise.resolve(new Blob(['x'])),
    )
    expect(res.ok).toBe(false)
  })

  it('write 同步丟出例外時不拋出', async () => {
    const env = fullEnv(() => {
      throw new Error('sync')
    })
    const res = await copyPngToClipboard(env, Promise.resolve(new Blob(['x'])))
    expect(res).toMatchObject({ ok: false, code: 'unknown', detail: 'sync' })
  })
})
