<script setup lang="ts">
import { computed } from 'vue'
import { collections, type ToolItem } from '@/config/tools'
import { useFavoritesStore } from '@/stores/favoritesStore'
import ToolIcon from './ToolIcon.vue'

const props = defineProps<{ items: ToolItem[] }>()
const favorites = useFavoritesStore()
const groups = computed(() => collections.map(group => ({
  ...group, items: props.items.filter(t => t.category === group.category)
})).filter(group => group.items.length))
</script>

<template>
  <section v-for="group in groups" :key="group.path" :class="group.icon">
    <h2><router-link :to="group.path">{{ group.label }} <ToolIcon name="chevron" :size="13" /></router-link></h2>
    <div class="grid">
      <article v-for="tool in group.items" :key="tool.path">
        <router-link :to="tool.path">
          <span class="symbol"><ToolIcon :name="tool.path" :size="21" /></span>
          <div><h3>{{ tool.label }}</h3><p>{{ tool.description }}</p></div>
        </router-link>
        <button class="icon-button" :aria-label="tool.label + '设为常用'" :aria-pressed="favorites.has(tool.path)" :title="favorites.has(tool.path) ? '取消常用' : '设为常用'" @click="favorites.toggle(tool.path)">
          <ToolIcon name="star" />
        </button>
      </article>
    </div>
  </section>
</template>

<style scoped>
section { --tint: var(--accent); margin-bottom: 12px; }
.development { --tint: var(--accent-cyan); }
.design { --tint: var(--accent-violet); }
.fun { --tint: var(--color-warning); }
h2 { display: flex; align-items: center; gap: 14px; margin-bottom: 5px; font-size: 13px; font-weight: 500; color: var(--text-secondary); }
h2::after { content: ''; flex: 1; height: 1px; background: var(--border); }
.grid { display: grid; grid-template-columns: repeat(auto-fill,minmax(min(100%,340px),1fr)); gap: 4px 12px; }
article, a { display: flex; align-items: center; color: inherit; gap: 6px; }
article { background: var(--bg-card); border-radius: 5px; padding-right: 8px; }
article a { flex: 1; padding: 14px 0 14px 14px; gap: 12px; }
article:hover, article:focus-within { background: var(--tag-bg); }
.symbol { display: grid; place-items: center; width: 36px; height: 36px; flex-shrink: 0; border-radius: 6px; color: var(--tint); background: color-mix(in srgb,var(--tint) 12%,transparent); }
h3 { font-size: 14px; font-weight: 600; }
p { color: var(--text-muted); font-size: 12px; margin-top: 2px; }
button { color: var(--text-muted); }
button[aria-pressed=true], a:hover { color: var(--accent); }
button[aria-pressed=true] svg { fill: currentColor; }
</style>
