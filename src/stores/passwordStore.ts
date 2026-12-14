import { ref, reactive, computed } from 'vue'
import { defineStore } from 'pinia'
import { generatePasswords, evaluateStrength, passwordCharacterGroups } from '@/utils/password'
import type { PasswordOptions } from '@/utils/password'
import { STRENGTH_COLORS, STRENGTH_LABELS } from '@/utils/password'

export const usePasswordStore = defineStore('password', () => {
  const opts = reactive<PasswordOptions>({
    length: 16,
    upper: true,
    lower: true,
    digits: true,
    symbols: true,
    excludeAmbiguous: false,
    count: 1,
  })

  const passwords = ref<string[]>([])

  const error = ref<string | null>(null)
  const poolSize = computed(() => passwordCharacterGroups(opts).join('').length)

  function generate() {
    error.value = null
    try {
      passwords.value = generatePasswords({ ...opts })
      if (!passwords.value.length) error.value = '请至少选择一种字符'
    } catch (reason) {
      passwords.value = []
      error.value = reason instanceof Error ? reason.message : '密码生成失败，请重试'
    }
  }

  function getStrength(pw: string) {
    return evaluateStrength(pw)
  }

  return {
    opts,
    passwords,
    generate,
    getStrength,
    error,
    poolSize,
    STRENGTH_COLORS,
    STRENGTH_LABELS,
  }
})
