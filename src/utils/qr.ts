import QRCode from 'qrcode'

export type QrMode = 'url' | 'text' | 'wifi'
export interface WifiOptions { ssid: string; password: string; security: 'WPA' | 'WEP' | 'nopass'; hidden: boolean }
export interface QrStyle { size: number; foreground: string; background: string; transparent: boolean }

export function wifiPayload(options: WifiOptions): string {
  if (!options.ssid.trim()) throw new Error('请输入 Wi-Fi 名称')
  if (options.security !== 'nopass' && !options.password) throw new Error('请输入 Wi-Fi 密码，或选择无密码网络')
  const escape = (value: string) => value.replace(/[\\;,:\"]/g, '\\$&')
  return `WIFI:T:${options.security};S:${escape(options.ssid)};${options.security === 'nopass' ? '' : `P:${escape(options.password)};`}H:${options.hidden ? 'true' : 'false'};;`
}

export function qrPayload(mode: QrMode, text: string, wifi: WifiOptions): string {
  let result = mode === 'wifi' ? wifiPayload(wifi) : text
  if (!result.trim()) throw new Error(mode === 'url' ? '请输入网址' : '请输入需要生成二维码的文字')
  if (mode === 'url') {
    result = result.trim()
    if (!/^[a-z][a-z\d+.-]*:/i.test(result)) result = `https://${result}`
    let url: URL
    try { url = new URL(result) } catch { throw new Error('请输入有效网址，例如 https://example.com') }
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) throw new Error('网址模式支持 http 和 https 链接')
    result = url.href
  }
  if (new TextEncoder().encode(result).length > 1800) throw new Error('内容过长，请精简到约 600 个汉字或 1800 个英文字符以内')
  return result
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(index => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4
  })
  return .2126 * r + .7152 * g + .0722 * b
}

export function createQrGraphic(payload: string, style: QrStyle) {
  if (!/^#[\da-f]{6}$/i.test(style.foreground) || !/^#[\da-f]{6}$/i.test(style.background)) throw new Error('请选择有效颜色')
  const light = luminance(style.transparent ? '#ffffff' : style.background)
  const dark = luminance(style.foreground)
  if ((light + .05) / (dark + .05) < 4.5) throw new Error('请使用深色图案和浅色背景，保证二维码容易扫描')
  if (!Number.isInteger(style.size) || style.size < 128 || style.size > 2048) throw new Error('二维码尺寸应为 128 到 2048 像素')
  const code = QRCode.create(payload, { errorCorrectionLevel: 'M' })
  const modules = code.modules
  const side = modules.size + 8
  let path = ''
  for (let row = 0; row < modules.size; row++) {
    for (let column = 0; column < modules.size; column++) {
      if (!modules.get(row, column)) continue
      const start = column
      while (column + 1 < modules.size && modules.get(row, column + 1)) column++
      const length = column - start + 1
      path += `M${start + 4} ${row + 4}h${length}v1h-${length}z`
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${style.size}" height="${style.size}" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges">${style.transparent ? '' : `<path fill="${style.background}" d="M0 0h${side}v${side}H0z"/>`}<path fill="${style.foreground}" d="${path}"/></svg>`
  return { svg, moduleCount: modules.size }
}
