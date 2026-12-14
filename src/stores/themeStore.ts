import { onScopeDispose, ref } from 'vue'
import { defineStore } from 'pinia'
import type { ThemeMode } from '@/types'

const STORAGE_KEY = 'tool-theme'

function readMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'light' || saved === 'dark' || saved === 'auto' ? saved : 'auto'
  } catch { return 'auto' }
}

export const useThemeStore = defineStore('theme', () => {
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  const mode = ref<ThemeMode>(readMode())
  const resolved = ref<'light' | 'dark'>('dark')

  function applyTheme() {
    resolved.value = mode.value === 'auto' ? (mediaQuery.matches ? 'dark' : 'light') : mode.value
    document.documentElement.setAttribute('data-theme', resolved.value)
    document.documentElement.style.colorScheme = resolved.value
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved.value === 'dark' ? '#141416' : '#f3f6fb')
  }
  function setMode(newMode: ThemeMode) {
    mode.value = newMode
    try { localStorage.setItem(STORAGE_KEY, newMode) } catch { /* 存储不可用时仍正常切换。 */ }
    applyTheme()
  }
  function toggle() { setMode(resolved.value === 'dark' ? 'light' : 'dark') }
  function onSystemChange() { if (mode.value === 'auto') applyTheme() }
  mediaQuery.addEventListener('change', onSystemChange)
  onScopeDispose(() => mediaQuery.removeEventListener('change', onSystemChange))
  applyTheme()
  return { mode, resolved, setMode, toggle }
})
