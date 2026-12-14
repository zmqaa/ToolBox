/**
 * 纯客户端图片压缩工具
 * 所有处理在浏览器 Canvas 上完成，图片不会离开本地
 */

export interface CompressOptions {
  /** 输出格式 */
  format: 'image/jpeg' | 'image/webp' | 'image/png'
  /** 质量 0.1-1.0（PNG 无损，此参数忽略） */
  quality: number
  /** 最大宽度（px），超过则等比缩放；0 表示不限制 */
  maxWidth: number
  /** 最大高度（px），超过则等比缩放；0 表示不限制 */
  maxHeight: number
}

export interface CompressResult {
  blob: Blob
  url: string
  size: number
  width: number
  height: number
  originalWidth: number
  originalHeight: number
}

/**
 * 将 File/Blob 加载为 HTMLImageElement
 */
function loadImage(file: File | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片加载失败，文件可能损坏或格式不受支持'))
    }
    img.src = url
  })
}

/**
 * 计算缩放后的尺寸
 */
function calcSize(
  srcW: number,
  srcH: number,
  maxW: number,
  maxH: number,
): { width: number; height: number } {
  let w = srcW
  let h = srcH

  if (maxW > 0 && w > maxW) {
    h = Math.round((h * maxW) / w)
    w = maxW
  }

  if (maxH > 0 && h > maxH) {
    w = Math.round((w * maxH) / h)
    h = maxH
  }

  return { width: Math.max(1, w), height: Math.max(1, h) }
}

/**
 * 压缩图片
 * @param file 原始图片文件
 * @param options 压缩选项
 * @returns 压缩结果（blob + 预览 url + 尺寸信息）
 */
export async function compressImage(
  file: File | Blob,
  options: CompressOptions,
): Promise<CompressResult> {
  const img = await loadImage(file)
  const { width, height } = calcSize(
    img.naturalWidth,
    img.naturalHeight,
    options.maxWidth,
    options.maxHeight,
  )

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 上下文创建失败')

  // 使用高质量缩放（平滑插值）
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  if (options.format === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
  }
  ctx.drawImage(img, 0, 0, width, height)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        canvas.width = 0
        canvas.height = 0
        if (!blob) {
          reject(new Error('压缩失败'))
          return
        }
        // 释放旧的 object URL 在调用方处理
        const url = URL.createObjectURL(blob)
        resolve({ blob, url, size: blob.size, width, height, originalWidth: img.naturalWidth, originalHeight: img.naturalHeight })
      },
      options.format,
      options.quality,
    )
  })
}

/**
 * 格式化文件大小为可读字符串
 */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/**
 * 计算压缩比（百分比，越小压得越狠）
 */
export function compressionRatio(original: number, compressed: number): string {
  if (original === 0) return '0%'
  return `${((compressed / original) * 100).toFixed(1)}%`
}
