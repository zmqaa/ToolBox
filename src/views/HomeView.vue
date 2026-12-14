<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { collections, searchTools } from '@/config/tools'
import { useFavoritesStore } from '@/stores/favoritesStore'
import ToolGrid from '@/components/common/ToolGrid.vue'
import ToolIcon from '@/components/common/ToolIcon.vue'

const props = defineProps<{ collectionPath?: string }>()
const favorites = useFavoritesStore()
const query = ref('')
const onlyFavorites = ref(false)
const search = ref<HTMLInputElement>()
const collection = computed(() => collections.find(c => c.path === props.collectionPath))
const items = computed(() => searchTools(query.value).filter(tool =>
  (!collection.value || tool.category === collection.value.category) &&
  (!onlyFavorites.value || favorites.has(tool.path))
))
watch(() => props.collectionPath, reset)
function reset() {
  query.value = ''
  onlyFavorites.value = false
}
function shortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.key !== '/' ||
    document.querySelector('dialog[open]') || (event.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')) return
  event.preventDefault()
  search.value?.focus()
}
onMounted(() => window.addEventListener('keydown', shortcut))
onUnmounted(() => window.removeEventListener('keydown', shortcut))
</script>

<template>
  <Teleport to="#tool-controls">
    <label class="search">
      <ToolIcon name="search" />
      <input ref="search" v-model="query" type="search" placeholder="搜索工具或用途" aria-label="搜索工具" aria-keyshortcuts="/" @keydown.esc="query = ''" />
      <kbd>/</kbd>
    </label>
  </Teleport>
  <section class="directory">
    <div class="filters">
      <button :aria-pressed="!onlyFavorites" @click="onlyFavorites = false">全部</button>
      <button :aria-pressed="onlyFavorites" @click="onlyFavorites = true"><ToolIcon name="star" :size="14" />常用</button>
      <span role="status">{{ items.length }} 个工具</span>
    </div>
    <ToolGrid :items="items" />
    <p v-if="favorites.persistenceError" role="alert">{{ favorites.persistenceError }}</p>
    <p v-if="!items.length">没有符合条件的工具 <button class="tool-button" @click="reset">重置筛选</button></p>
  </section>
</template>

<style scoped>
.search, .filters, button { display: flex; align-items: center; gap: 7px; }
.search { width: min(340px,48vw); height: 31px; padding: 0 9px; border: 1px solid var(--border-strong); border-radius: 5px; background: var(--bg-page); color: var(--text-muted); }
.search:focus-within { border-color: var(--accent); }
.search input { flex: 1; min-width: 0; font: inherit; background: transparent; color: var(--text-primary); border: none; }
.search input::placeholder { color: var(--text-muted); }
:root .search input:focus-visible { outline: none; }
kbd { border: 1px solid var(--border-strong); border-radius: 3px; font-size: 11px; padding: 1px 5px; }
.directory { padding: 0 clamp(12px,2vw,40px) 16px; }
.filters { padding: 12px 0; font-size: 13px; color: var(--text-muted); }
.filters button { padding: 0 13px; height: 30px; background: transparent; color: var(--text-secondary); border-radius: 4px; }
.filters button:hover { background: var(--tag-bg); }
.filters button[aria-pressed=true] { color: var(--accent); background: var(--accent-light); }
.filters span { margin-left: auto; font-size: 12px; }
p { padding: 32px; color: var(--text-muted); text-align: center; }
@media (max-width: 480px) { kbd { display: none; } }
</style>
