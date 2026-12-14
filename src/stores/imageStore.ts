import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import JSZip from 'jszip'
import { compressImage, formatSize, type CompressOptions } from '@/utils/imageCompress'

export interface ImageItem {
  id: string
  file: File
  originalUrl: string
  originalWidth: number
  originalHeight: number
  compressedBlob: Blob | null
  compressedUrl: string
  compressedWidth: number
  compressedHeight: number
  status: 'pending' | 'processing' | 'done' | 'error'
  error: string | null
  optionsKey: string
}

function outputExtension(format: string): string {
  return format === 'image/jpeg' ? 'jpg' : format.split('/')[1]
}

function outputName(item: ImageItem, format: string): string {
  const name = item.file.name.replace(/\.[^.]+$/, '')
  return `${name}_compressed.${outputExtension(format)}`
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const useImageStore = defineStore('image', () => {
  const items = ref<ImageItem[]>([])
  const selectedId = ref('')

  const quality = ref(0.7)
  const format = ref<'image/jpeg' | 'image/webp' | 'image/png'>('image/jpeg')
  const maxWidth = ref(1920)
  const maxHeight = ref(0)

  const isProcessing = ref(false)
  const isCreatingZip = ref(false)
  const error = ref<string | null>(null)
  const processedCount = ref(0)
  let processingPromise: Promise<void> | null = null

  const selectedItem = computed(
    () => items.value.find((item) => item.id === selectedId.value) ?? items.value[0] ?? null,
  )
  const hasImage = computed(() => items.value.length > 0)
  const completedItems = computed(() => items.value.filter((item) => item.status === 'done' && item.compressedBlob && item.optionsKey === currentKey()))
  const canDownloadSelected = computed(() => selectedItem.value !== null && completedItems.value.includes(selectedItem.value))
  const hasResult = computed(() => completedItems.value.length > 0)
  const allDone = computed(
    () => items.value.length > 0 && completedItems.value.length === items.value.length,
  )
  const totalOriginalSize = computed(() =>
    items.value.reduce((total, item) => total + item.file.size, 0),
  )
  const totalCompressedSize = computed(() =>
    items.value.reduce((total, item) => total + (item.compressedBlob?.size ?? 0), 0),
  )
  const totalSavedText = computed(() => {
    if (!totalOriginalSize.value || !allDone.value) return '0%'
    return `${((1 - totalCompressedSize.value / totalOriginalSize.value) * 100).toFixed(1)}%`
  })

  async function addFiles(fileList: File[] | FileList) {
    error.value = null
    const files = Array.from(fileList)
    const imageFiles = files.filter((file) => file.type.startsWith('image/'))

    if (!imageFiles.length) {
      error.value = '请选择图片文件'
      return
    }
    if (imageFiles.length !== files.length) {
      error.value = `已忽略 ${files.length - imageFiles.length} 个非图片文件`
    }

    const newItems = imageFiles.map<ImageItem>((file) => ({
      id: crypto.randomUUID(),
      file,
      originalUrl: URL.createObjectURL(file),
      originalWidth: 0,
      originalHeight: 0,
      compressedBlob: null,
      compressedUrl: '',
      compressedWidth: 0,
      compressedHeight: 0,
      status: 'pending',
      error: null,
      optionsKey: '',
    }))

    items.value.push(...newItems)
    if (!selectedId.value) selectedId.value = newItems[0].id

    await runCompress()
  }

  function currentOptions(): CompressOptions {
    return { format: format.value, quality: quality.value, maxWidth: maxWidth.value, maxHeight: maxHeight.value }
  }

  function currentKey(): string {
    return JSON.stringify(currentOptions())
  }

  async function drainQueue() {
    while (true) {
      const item = items.value.find(candidate => candidate.status === 'pending')
      if (!item) return
      const options = currentOptions()
      const key = JSON.stringify(options)
      item.status = 'processing'
      item.error = null
      try {
        const result = await compressImage(item.file, options)
        if (!items.value.includes(item) || key !== currentKey()) {
          URL.revokeObjectURL(result.url)
          if (items.value.includes(item)) item.status = 'pending'
          continue
        }
        if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
        item.originalWidth = result.originalWidth
        item.originalHeight = result.originalHeight
        item.compressedBlob = result.blob
        item.compressedUrl = result.url
        item.compressedWidth = result.width
        item.compressedHeight = result.height
        item.optionsKey = key
        item.status = 'done'
      } catch (reason) {
        if (!items.value.includes(item)) continue
        if (key !== currentKey()) {
          item.status = 'pending'
          continue
        }
        item.status = 'error'
        item.error = reason instanceof Error ? reason.message : '压缩处理失败'
      }
      processedCount.value = items.value.filter(candidate => candidate.status === 'done' || candidate.status === 'error').length
      // 图片之间交还主线程，允许进度和用户操作及时更新。
      await new Promise<void>(resolve => setTimeout(resolve, 0))
    }
  }

  function runCompress(): Promise<void> {
    const key = currentKey()
    for (const item of items.value) {
      if (item.status !== 'processing' && (item.optionsKey !== key || item.status === 'error')) {
        item.status = 'pending'
        item.error = null
      }
    }
    if (!items.value.some(item => item.status === 'pending')) return processingPromise ?? Promise.resolve()
    if (!processingPromise) {
      error.value = null
      processedCount.value = items.value.filter(item => item.status === 'done').length
      isProcessing.value = true
      processingPromise = Promise.resolve().then(drainQueue).finally(() => {
        processingPromise = null
        isProcessing.value = false
        const failed = items.value.filter(item => item.status === 'error').length
        if (failed) error.value = `${failed} 张图片处理失败，可移除失败项后下载其余图片`
        if (items.value.some(item => item.status === 'pending')) void runCompress()
      })
    }
    return processingPromise
  }

  function selectItem(id: string) {
    selectedId.value = id
  }

  function removeItem(id: string) {
    const index = items.value.findIndex((item) => item.id === id)
    if (index < 0) return
    const [item] = items.value.splice(index, 1)
    URL.revokeObjectURL(item.originalUrl)
    if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
    if (selectedId.value === id) {
      selectedId.value = items.value[index]?.id ?? items.value[index - 1]?.id ?? ''
    }
    processedCount.value = items.value.filter(candidate => candidate.status === 'done' || candidate.status === 'error').length
    const failed = items.value.filter(candidate => candidate.status === 'error').length
    error.value = failed ? `${failed} 张图片处理失败，可移除失败项后下载其余图片` : null
  }

  function download(item: ImageItem | null = selectedItem.value) {
    if (!item?.compressedBlob || item.status !== 'done' || item.optionsKey !== currentKey()) return
    triggerDownload(item.compressedBlob, outputName(item, item.compressedBlob!.type))
  }

  async function downloadAll() {
    if (!completedItems.value.length || isCreatingZip.value) return
    const snapshot = [...completedItems.value]
    isCreatingZip.value = true
    error.value = null

    try {
      const zip = new JSZip()
      const usedNames = new Set<string>()

      for (const item of snapshot) {
        let filename = outputName(item, item.compressedBlob!.type)
        let suffix = 2
        while (usedNames.has(filename)) {
          const dot = filename.lastIndexOf('.')
          filename = `${filename.slice(0, dot)}_${suffix}${filename.slice(dot)}`
          suffix += 1
        }
        usedNames.add(filename)
        zip.file(filename, item.compressedBlob!)
      }

      const blob = await zip.generateAsync({ type: 'blob' })
      triggerDownload(blob, `compressed_images_${snapshot.length}.zip`)
    } catch {
      error.value = 'ZIP 打包失败，请重试'
    } finally {
      isCreatingZip.value = false
    }
  }

  function clear() {
    for (const item of items.value) {
      URL.revokeObjectURL(item.originalUrl)
      if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
    }
    items.value = []
    selectedId.value = ''
    processedCount.value = 0
    error.value = null
  }

  return {
    items,
    selectedId,
    selectedItem,
    quality,
    format,
    maxWidth,
    maxHeight,
    isProcessing,
    isCreatingZip,
    error,
    processedCount,
    hasImage,
    hasResult,
    canDownloadSelected,
    allDone,
    completedItems,
    totalOriginalSize,
    totalCompressedSize,
    totalOriginalSizeText: computed(() => formatSize(totalOriginalSize.value)),
    totalCompressedSizeText: computed(() => formatSize(totalCompressedSize.value)),
    totalSavedText,
    addFiles,
    runCompress,
    selectItem,
    removeItem,
    download,
    downloadAll,
    clear,
  }
})
