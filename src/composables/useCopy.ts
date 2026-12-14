import { onScopeDispose, ref } from 'vue'

export function useCopy() {
  const justCopied = ref(false)
  const copiedKey = ref<string | null>(null)
  const copyError = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined
  let attempt = 0

  async function copy(text: string, key = 'default'): Promise<boolean> {
    const current = ++attempt
    clearTimeout(timer)
    justCopied.value = false
    copiedKey.value = null
    copyError.value = ''
    try {
      await navigator.clipboard.writeText(text)
      if (current !== attempt) return false
      justCopied.value = true
      copiedKey.value = key
      timer = setTimeout(() => {
        justCopied.value = false
        copiedKey.value = null
      }, 1500)
      return true
    } catch {
      if (current === attempt) copyError.value = '复制失败，请允许剪贴板访问，或选中文本手动复制'
      return false
    }
  }

  onScopeDispose(() => {
    attempt++
    clearTimeout(timer)
  })
  return { copy, justCopied, copiedKey, copyError }
}
