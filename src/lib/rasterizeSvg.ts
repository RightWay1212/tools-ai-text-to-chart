import { pngSize, type PngErrorCode } from '@/lib/exportPng'

export class PngError extends Error {
  code: PngErrorCode
  constructor(code: PngErrorCode, message = '') {
    super(message)
    this.name = 'PngError'
    this.code = code
  }
}

function loadSvgImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      reject(new PngError('no-url'))
      return
    }
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
    const img = new Image()
    // onload 或 onerror 之後立刻釋放，成功與失敗都一樣。
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new PngError('image-load'))
    }
    img.src = url
  })
}

// 把 SVG 字串畫到不透明白底的 canvas 並輸出 PNG Blob。失敗時丟出 PngError。
export async function svgToPngBlob(
  svg: string,
  width: number,
  height: number,
  scale: number,
): Promise<Blob> {
  const img = await loadSvgImage(svg)
  const size = pngSize(width, height, scale)
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null
  if (!ctx) throw new PngError('no-canvas')
  if (typeof canvas.toBlob !== 'function') throw new PngError('no-to-blob')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size.width, size.height)
  ctx.drawImage(img, 0, 0, size.width, size.height)
  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob(blob => {
        if (blob) resolve(blob)
        else reject(new PngError('blob-null'))
      }, 'image/png')
    } catch (e) {
      reject(new PngError('unknown', e instanceof Error ? e.message : ''))
    }
  })
}
