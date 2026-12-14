import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { defaultFavoritePaths, tools } from '@/config/tools'
import { normalizeFavorites } from '@/utils/favorites'

const storageKey = 'tool-favorites-v1'
function readFavorites(): string[] {
  try {
    const saved = localStorage.getItem(storageKey)
    return saved === null ? [...defaultFavoritePaths] : normalizeFavorites(JSON.parse(saved))
  } catch { return [...defaultFavoritePaths] }
}
export const useFavoritesStore = defineStore('favorites', () => {
  const paths = ref<string[]>(readFavorites())
  const persistenceError = ref('')
  const items = computed(() => paths.value.flatMap(path => {
    const tool = tools.find(item => item.path === path)
    return tool ? [tool] : []
  }))
  function has(path: string) { return paths.value.includes(path) }
  function toggle(path: string) {
    if (!tools.some(tool => tool.path === path)) return
    paths.value = has(path) ? paths.value.filter(item => item !== path) : [...paths.value, path]
    persistenceError.value = ''
    try { localStorage.setItem(storageKey, JSON.stringify(paths.value)) }
    catch { persistenceError.value = '常用入口已在本次页面更新，当前浏览器暂时无法保存设置' }
  }
  return { paths, items, has, toggle, persistenceError }
})
