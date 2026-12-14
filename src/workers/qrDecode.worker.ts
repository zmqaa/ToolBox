import jsQR from 'jsqr'

self.onmessage = (event: MessageEvent<{ pixels: Uint8ClampedArray; width: number; height: number }>) => {
  try {
    const { pixels, width, height } = event.data
    const result = jsQR(pixels, width, height, { inversionAttempts: 'attemptBoth' })
    self.postMessage({ text: result?.data ?? null })
  } catch { self.postMessage({ error: '二维码识别失败，请换一张清晰图片重试' }) }
}
