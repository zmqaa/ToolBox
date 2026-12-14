<script setup lang="ts">
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { createQrGraphic, qrPayload, type QrMode, type WifiOptions } from '@/utils/qr'
import { downloadBlob, loadLocalImage, svgToPng } from '@/utils/download'
import { useCopy } from '@/composables/useCopy'

const mode = ref<QrMode | 'read'>('url')
const text = ref('https://tool.zmqaa.com/')
const wifi = reactive<WifiOptions>({ ssid: '', password: '', security: 'WPA', hidden: false })
const style = reactive({ size: 512, foreground: '#182742', background: '#ffffff', transparent: false })
const svg = ref('')
const payload = ref('')
const error = ref('')
const busy = ref(false)
const saving = ref(false)
const decoded = ref<string | null>(null)
const reading = ref(false)
const readError = ref('')
const filename = ref('')
const fileInput = ref<HTMLInputElement>()
const { copy, justCopied, copyError } = useCopy()
const preview = computed(() => svg.value ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.value)}` : '')
const modes = [{ id: 'url', label: '网址' }, { id: 'text', label: '文字' }, { id: 'wifi', label: 'Wi-Fi' }, { id: 'read', label: '识别图片' }] as const
let timer: ReturnType<typeof setTimeout> | undefined
let readRun = 0
let cancelWorker: (() => void) | undefined

watch([mode, text, wifi, style], () => {
  clearTimeout(timer)
  svg.value = ''
  payload.value = ''
  error.value = ''
  if (mode.value === 'read') { busy.value = false; return }
  busy.value = true
  timer = setTimeout(() => {
    try {
      const result = qrPayload(mode.value as QrMode, text.value, wifi)
      svg.value = createQrGraphic(result, style).svg
      payload.value = result
    } catch (reason) { error.value = reason instanceof Error ? reason.message : '生成失败，请精简内容后重试' }
    finally { busy.value = false }
  }, 150)
}, { deep: true, immediate: true })

function setMode(next: typeof mode.value) {
  if (next === mode.value) return
  if (mode.value === 'read') { readRun++; cancelWorker?.(); reading.value = false }
  if (next === 'text' && mode.value === 'url') text.value = ''
  if (next === 'url' && mode.value !== 'url') text.value = 'https://tool.zmqaa.com/'
  mode.value = next
}
async function save(format: 'png' | 'svg') {
  if (!svg.value || saving.value) return
  saving.value = true
  error.value = ''
  const source = svg.value
  const size = style.size
  try { downloadBlob(format === 'svg' ? new Blob([source], { type: 'image/svg+xml' }) : await svgToPng(source, size, size), `qrcode-${size}.${format}`) }
  catch (reason) { error.value = reason instanceof Error ? reason.message : '导出失败，请重试' }
  finally { saving.value = false }
}
function decodePixels(pixels: Uint8ClampedArray, width: number, height: number): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/qrDecode.worker.ts', import.meta.url), { type: 'module' })
    const finish = (result: string | null, reason?: string) => {
      worker.terminate()
      clearTimeout(timeout)
      if (cancelWorker === cancel) cancelWorker = undefined
      if (reason) reject(new Error(reason)); else resolve(result)
    }
    const cancel = () => finish(null, '识别已取消')
    const timeout = setTimeout(() => finish(null, '识别超时，请裁剪二维码区域后重试'), 12000)
    cancelWorker = cancel
    worker.onmessage = (event: MessageEvent<{ text?: string | null; error?: string }>) => finish(event.data.text ?? null, event.data.error)
    worker.onerror = () => finish(null, '图片识别失败，请换一张图片重试')
    worker.postMessage({ pixels, width, height }, [pixels.buffer])
  })
}
async function readFile(file: File) {
  const run = ++readRun
  cancelWorker?.()
  reading.value = true
  readError.value = ''
  decoded.value = null
  filename.value = file.name
  try {
    if (!file.type.startsWith('image/')) throw new Error('请选择二维码图片')
    if (file.size > 20 * 1024 * 1024) throw new Error('请选择小于 20 MB 的图片')
    const image = await loadLocalImage(file)
    if (run !== readRun) return
    if (image.naturalWidth * image.naturalHeight > 40_000_000) throw new Error('图片分辨率过大，请先裁剪二维码区域')
    const ratio = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio))
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('当前浏览器无法读取图片')
    let result: string | null
    try {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
      result = await decodePixels(pixels.data, pixels.width, pixels.height)
    } finally { canvas.width = 0; canvas.height = 0 }
    if (run !== readRun) return
    if (result === null) throw new Error('未找到二维码，请使用清晰、完整的二维码图片，必要时先裁剪多余背景')
    decoded.value = result
  } catch (reason) { if (run === readRun) readError.value = reason instanceof Error ? reason.message : '识别失败，请重试' }
  finally { if (run === readRun) reading.value = false }
}
function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.files?.[0]) void readFile(input.files[0])
  input.value = ''
}
function onDrop(event: DragEvent) { if (event.dataTransfer?.files[0]) void readFile(event.dataTransfer.files[0]) }
function onPaste(event: ClipboardEvent) {
  const file = Array.from(event.clipboardData?.items ?? []).find(item => item.type.startsWith('image/'))?.getAsFile()
  if (file) { event.preventDefault(); void readFile(file) }
}
onUnmounted(() => { clearTimeout(timer); readRun++; cancelWorker?.() })
</script>

<template>
  <div class="tool-workbench">
    <div class="tool-workbench-body" @paste="mode === 'read' && onPaste($event)">
      <div class="tool-tabs" role="group" aria-label="二维码模式"><button v-for="item in modes" :key="item.id" :aria-pressed="mode === item.id" @click="setMode(item.id)">{{ item.label }}</button></div>
      <div v-if="mode !== 'read'" class="tool-workbench-grid">
        <section class="tool-panel">
          <h3>填写内容</h3>
          <label v-if="mode === 'url'" class="tool-field"><span>网页地址</span><input v-model="text" type="url" placeholder="https://example.com" autocomplete="off" /></label>
          <label v-if="mode === 'text'" class="tool-field"><span>文字内容</span><textarea v-model="text" placeholder="输入说明、联系方式或一段文字" maxlength="1800"></textarea></label>
          <template v-if="mode === 'wifi'">
            <label class="tool-field"><span>Wi-Fi 名称</span><input v-model="wifi.ssid" placeholder="填写网络名称" maxlength="64" autocomplete="off" /></label>
            <label class="tool-field"><span>加密方式</span><select v-model="wifi.security"><option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="nopass">无密码</option></select></label>
            <label v-if="wifi.security !== 'nopass'" class="tool-field"><span>Wi-Fi 密码</span><input v-model="wifi.password" type="password" autocomplete="new-password" maxlength="128" /></label>
            <label class="tool-checkbox"><input v-model="wifi.hidden" type="checkbox" />隐藏网络</label>
          </template>
          <h3 class="appearance-heading">图片样式</h3>
          <label class="tool-field"><span>导出尺寸</span><select v-model.number="style.size"><option v-for="size in [256, 512, 1024, 2048]" :key="size" :value="size">{{ size }} × {{ size }} 像素</option></select></label>
          <div class="tool-field-row"><label class="tool-field"><span>图案颜色</span><input v-model="style.foreground" type="color" /></label><label class="tool-field"><span>背景颜色</span><input v-model="style.background" type="color" :disabled="style.transparent" /></label></div>
          <label class="tool-checkbox"><input v-model="style.transparent" type="checkbox" />透明背景</label>
          <p class="tool-note">二维码内容在本地生成，Wi-Fi 密码不会上传或保存。{{ style.transparent ? '透明二维码适合放在浅色背景上。' : '保留四周留白，有利于手机扫描。' }}</p>
        </section>
        <section class="tool-panel tool-preview-panel">
          <div class="tool-subheading"><h3>二维码预览</h3><span>{{ style.size }} × {{ style.size }}</span></div>
          <div class="qr-stage"><img v-if="preview" :src="preview" alt="生成的二维码" /><p v-else class="tool-empty">{{ busy ? '正在生成…' : '填写内容后，二维码会显示在这里' }}</p></div>
          <p v-if="error" class="tool-message error" role="alert">{{ error }}</p>
          <div class="tool-actions"><button class="tool-button primary" :disabled="!svg || saving" @click="save('png')">{{ saving ? '正在导出…' : '下载 PNG' }}</button><button class="tool-button" :disabled="!svg || saving" @click="save('svg')">下载 SVG</button></div>
          <p v-if="mode !== 'wifi' && payload" class="qr-content tool-note">{{ payload }}</p>
        </section>
      </div>
      <section v-else class="tool-panel qr-reader" @dragover.prevent @drop.prevent="onDrop">
        <h3>识别二维码图片</h3>
        <input ref="fileInput" type="file" accept="image/*" hidden @change="onFile" />
        <button class="reader-drop" @click="fileInput?.click()"><strong>{{ reading ? '正在本地识别…' : '选择或拖入二维码图片' }}</strong><span>支持 PNG、JPG、WebP 等图片，也可以在本页粘贴截图</span></button>
        <p v-if="filename" class="tool-note">{{ filename }}</p>
        <p v-if="readError" class="tool-message error" role="alert">{{ readError }}</p>
        <template v-if="decoded !== null"><label class="tool-field"><span>识别到的内容</span><textarea :value="decoded" readonly aria-label="二维码识别结果"></textarea></label><button class="tool-button primary" @click="copy(decoded)">{{ justCopied ? '已复制' : '复制内容' }}</button></template>
        <p v-if="copyError" class="tool-message error" role="alert">{{ copyError }}</p>
        <p class="tool-note reader-note">图片留在浏览器本地，识别后的网址不会自动打开。</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.appearance-heading { padding-top: 20px; margin-top: 22px; border-top: 1px solid var(--border); }
.qr-stage { display: flex; justify-content: center; align-items: center; min-height: max(330px, 55dvh); padding: 28px; border-radius: 5px; background: var(--bg-card); }
.qr-stage img { display: block; width: min(100%, 42dvh, 512px); height: auto; background: white; }
.qr-content { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--border); text-align: center; word-break: break-all; }
.qr-reader { width: 100%; }.reader-drop { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; width: 100%; min-height: 220px; padding: 24px; margin-bottom: 18px; border: 1px dashed var(--accent-border); border-radius: 5px; background: var(--accent-light); color: var(--accent); }.reader-drop strong { font-size: 16px; font-weight: 550; }.reader-drop span { font-size: 12px; color: var(--text-muted); }.reader-note { margin-top: 18px; }
@media (max-width: 900px) { .tool-preview-panel { grid-row: 1; }.qr-stage { min-height: 250px; }.qr-stage img { width: min(100%, 240px); } }
</style>
