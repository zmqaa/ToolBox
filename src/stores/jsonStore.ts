import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { JsonParseResult } from '@/types'
import { parseJson } from '@/utils/jsonParser'

export const useJsonStore = defineStore('json', () => {
  const rawString = ref('')
  const hasContent = computed(() => rawString.value.trim().length > 0)
  const parseResult = computed<JsonParseResult>(() => hasContent.value
    ? parseJson(rawString.value)
    : { success: false, error: '', line: 0, column: 0 })
  const parsedData = computed(() => parseResult.value.success ? parseResult.value.data : null)
  const formattedJson = computed(() => parseResult.value.success ? parseResult.value.formatted : '')
  const isValid = computed(() => parseResult.value.success)
  const error = computed(() => parseResult.value.success ? null : parseResult.value.error || null)
  const errorLine = computed(() => parseResult.value.success ? 0 : parseResult.value.line)
  const errorColumn = computed(() => parseResult.value.success ? 0 : parseResult.value.column)
  const lineCount = computed(() => parseResult.value.success ? parseResult.value.lineCount : 0)
  const byteSize = computed(() => parseResult.value.success ? parseResult.value.size : new Blob([rawString.value]).size)

  function setRawString(value: string) {
    rawString.value = value
  }

  function doFormat() {
    if (isValid.value) rawString.value = formattedJson.value
  }

  function doMinify() {
    if (parseResult.value.success) rawString.value = JSON.stringify(parseResult.value.data)
  }

  function clear() {
    rawString.value = ''
  }

  return {
    rawString,
    error,
    errorLine,
    errorColumn,
    parsedData,
    formattedJson,
    isValid,
    hasContent,
    lineCount,
    byteSize,
    parseResult,
    setRawString,
    doFormat,
    doMinify,
    clear,
  }
})
