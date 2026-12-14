<script setup lang="ts">
import ToolIcon from '@/components/common/ToolIcon.vue'
defineProps<{ rail: boolean }>()
const icons = { light: 'sun', dark: 'moon', auto: 'monitor' }
import { useThemeStore } from '@/stores/themeStore'
import type { ThemeMode } from '@/types'

const theme = useThemeStore()
const options: { mode: ThemeMode; label: string }[] = [
  { mode: 'light', label: '浅色' },
  { mode: 'dark', label: '深色' },
  { mode: 'auto', label: '跟随系统' },
]
</script>

<template>
  <div class="theme-switch" :class="{ rail }" role="group" aria-label="页面主题">
    <button v-for="option in options" :key="option.mode" :aria-label="option.label" :aria-pressed="theme.mode === option.mode" :title="option.label" @click="theme.setMode(option.mode)">
      <ToolIcon :name="icons[option.mode]" />
    </button>
  </div>
</template>

<style scoped>
.theme-switch { display: flex; justify-content: center; gap: 4px; padding: 7px; border-top: 1px solid var(--border); }
.rail { flex-direction: column; }
button { display: grid; place-items: center; width: 100%; height: 30px; border-radius: 4px; background: transparent; color: var(--text-muted); }
button:hover { background: var(--tag-bg); }
button[aria-pressed=true] { background: var(--accent-light); color: var(--accent); }
</style>
