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

function readDimensions(item: ImageItem): Promise<void> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      item.originalWidth = image.naturalWidth
      item.originalHeight = image.naturalHeight
      resolve()
    }
    image.onerror = () => resolve()
    image.src = item.originalUrl
  })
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
  let compressionRun = 0

  const selectedItem = computed(
    () => items.value.find((item) => item.id === selectedId.value) ?? items.value[0] ?? null,
  )
  const hasImage = computed(() => items.value.length > 0)
  const completedItems = computed(() => items.value.filter((item) => item.compressedBlob))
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
    }))

    items.value.push(...newItems)
    if (!selectedId.value) selectedId.value = newItems[0].id

    await Promise.all(newItems.map(readDimensions))
    await runCompress()
  }

  async function runCompress() {
    if (!items.value.length) return

    const run = ++compressionRun
    isProcessing.value = true
    processedCount.value = 0
    error.value = null
    const options: CompressOptions = {
      format: format.value,
      quality: quality.value,
      maxWidth: maxWidth.value,
      maxHeight: maxHeight.value,
    }

    for (const item of items.value) {
      if (run !== compressionRun) return
      item.status = 'processing'
      item.error = null

      try {
        const result = await compressImage(item.file, options)
        if (run !== compressionRun) {
          URL.revokeObjectURL(result.url)
          return
        }
        if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
        item.compressedBlob = result.blob
        item.compressedUrl = result.url
        item.compressedWidth = result.width
        item.compressedHeight = result.height
        item.status = 'done'
      } catch (reason) {
        item.status = 'error'
        item.error = reason instanceof Error ? reason.message : '压缩处理失败'
      }
      processedCount.value += 1
    }

    if (run === compressionRun) {
      isProcessing.value = false
      const failed = items.value.filter((item) => item.status === 'error').length
      if (failed) error.value = `${failed} 张图片处理失败`
    }
  }

  function selectItem(id: string) {
    selectedId.value = id
  }

  function removeItem(id: string) {
    const index = items.value.findIndex((item) => item.id === id)
    if (index < 0) return
    const restartCompression = isProcessing.value
    if (restartCompression) {
      compressionRun += 1
      isProcessing.value = false
    }
    const [item] = items.value.splice(index, 1)
    URL.revokeObjectURL(item.originalUrl)
    if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
    if (selectedId.value === id) {
      selectedId.value = items.value[index]?.id ?? items.value[index - 1]?.id ?? ''
    }
    if (restartCompression && items.value.length) void runCompress()
  }

  function download(item: ImageItem | null = selectedItem.value) {
    if (!item?.compressedBlob) return
    triggerDownload(item.compressedBlob, outputName(item, format.value))
  }

  async function downloadAll() {
    if (!completedItems.value.length || isCreatingZip.value) return
    isCreatingZip.value = true
    error.value = null

    try {
      const zip = new JSZip()
      const usedNames = new Set<string>()

      for (const item of completedItems.value) {
        let filename = outputName(item, format.value)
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
      triggerDownload(blob, `compressed_images_${completedItems.value.length}.zip`)
    } catch {
      error.value = 'ZIP 打包失败，请重试'
    } finally {
      isCreatingZip.value = false
    }
  }

  function clear() {
    compressionRun += 1
    for (const item of items.value) {
      URL.revokeObjectURL(item.originalUrl)
      if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
    }
    items.value = []
    selectedId.value = ''
    isProcessing.value = false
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
