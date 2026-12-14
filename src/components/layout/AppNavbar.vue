<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { collections, tools, collectionForTool } from '@/config/tools'
import ToolIcon from '@/components/common/ToolIcon.vue'
import ThemeToggle from './ThemeToggle.vue'

const route = useRoute()
const mainContent = ref<HTMLElement>()
const drawer = ref<HTMLDialogElement>()
const mobile = window.matchMedia('(max-width: 860px)')
const compact = ref(mobile.matches)
const collapsed = ref(false)
try { collapsed.value = localStorage.getItem('tool-sidebar') === 'closed' } catch {}
const rail = computed(() => !compact.value && collapsed.value)
const groups = collections.map(group => ({ ...group, items: tools.filter(t => t.category === group.category) }))
const parent = computed(() => collectionForTool(route.path))
const current = computed(() => [...tools, ...collections].find(t => t.path === route.path))


function toggle() {
  if (compact.value) return drawer.value?.showModal()
  collapsed.value = !collapsed.value
  try { localStorage.setItem('tool-sidebar', collapsed.value ? 'closed' : 'open') } catch {}
}
function onLayoutChange() {
  if (compact.value) drawer.value?.close()
  compact.value = mobile.matches
}
function shortcut(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'b' && !event.repeat) {
    event.preventDefault()
    if (compact.value && drawer.value?.open) drawer.value.close()
    else toggle()
  }
}
watch(() => route.path, () => {
  if (compact.value) drawer.value?.close()
  mainContent.value?.scrollTo(0, 0)
})
onMounted(() => {
  mobile.addEventListener('change', onLayoutChange)
  window.addEventListener('keydown', shortcut)
})
onUnmounted(() => {
  mobile.removeEventListener('change', onLayoutChange)
  window.removeEventListener('keydown', shortcut)
})
</script>

<template>
  <a class="skip-link" href="#main-content" @click.prevent="mainContent?.focus()">跳至主要内容</a>
  <div class="shell" :class="{ rail }">
    <component :is="compact ? 'dialog' : 'aside'" ref="drawer" class="sidebar" aria-label="工具导航" @click.self="compact && drawer?.close()">
      <div class="sidebar-body">
        <router-link class="brand" to="/" title="工具空间" @click="compact && drawer?.close()"><img src="/favicon.svg" width="25" height="25" alt="工具空间" /><span v-if="!rail" aria-hidden="true">工具空间</span></router-link>
        <button v-if="compact" class="icon-button close" aria-label="关闭导航" @click="drawer?.close()"><ToolIcon name="close" /></button>
        <nav>
          <router-link @click="compact && drawer?.close()" to="/" title="全部工具" aria-label="全部工具"><ToolIcon name="/" /><span v-if="!rail">全部工具</span></router-link>
          <section v-for="group in groups" :key="group.path">
            <router-link v-if="!rail" @click="compact && drawer?.close()" class="group" :to="group.path">{{ group.label }} <ToolIcon name="chevron" :size="12" /></router-link>
            <router-link v-for="tool in group.items" @click="compact && drawer?.close()" :key="tool.path" :to="tool.path" :title="tool.label" :aria-label="tool.label">
              <ToolIcon :name="tool.path" /><span v-if="!rail">{{ tool.label }}</span>
            </router-link>
          </section>
        </nav>
        <ThemeToggle :rail="rail" />
      </div>
    </component>
    <header>
      <button class="icon-button" title="切换导航 (Ctrl / ⌘ + B)" aria-label="切换导航" aria-keyshortcuts="Control+b Meta+b" @click="toggle"><ToolIcon :name="compact ? 'menu' : 'panel'" /></button>
      <div class="crumb" v-if="parent"><router-link :to="parent.path">{{ parent.label }}</router-link><ToolIcon name="chevron" :size="13" /></div>
      <h1 :title="current?.description">{{ current?.label ?? '全部工具' }}</h1>
      <div id="tool-controls"></div>
    </header>
    <main id="main-content" ref="mainContent" tabindex="-1"><router-view /></main>
    <footer>
      <span v-if="!parent">按 / 搜索工具</span>
      <span v-if="parent" class="hint">{{ current?.description }}</span>
      <span class="local"><ToolIcon name="shield" :size="14" /> 本地处理</span>
    </footer>
  </div>
</template>

<style scoped>
.shell {
  height: 100vh; height: 100dvh; display: grid;
  grid-template-columns: 180px minmax(0,1fr);
  grid-template-rows: 46px minmax(0,1fr) auto;
  font-size: 13px;
}
.rail { grid-template-columns: 48px minmax(0,1fr); }
.sidebar { grid-row: 1/-1; border: 0; border-right: 1px solid var(--border); background: var(--bg-sidebar); color: inherit; }
.sidebar-body { position: relative; height: 100%; display: flex; flex-direction: column; }
.brand, nav a, header, .crumb, footer, .local { display: flex; align-items: center; gap: 10px; }
.brand { min-height: 46px; padding: 0 13px; border-bottom: 1px solid var(--border); font-size: 15px; font-weight: 600; color: inherit; }
nav { overflow: auto; flex: 1; padding: 9px 7px; }
nav a { height: 33px; padding: 0 10px; color: var(--text-secondary); border-radius: 5px; }
nav .group { margin-top: 9px; font-size: 12px; color: var(--text-muted); justify-content: space-between; height: 28px; }
nav a:hover { background: var(--tag-bg); color: var(--text-primary); }
nav a.router-link-exact-active { color: var(--accent); background: var(--accent-light); font-weight: 600; }
.rail nav a, .rail .brand { padding: 0; justify-content: center; }
.rail section { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--border); }
header, footer { background: var(--bg-header); padding: 0 14px; }
header { border-bottom: 1px solid var(--border); padding-left: 8px; }
.crumb, .crumb a, footer { color: var(--text-muted); }
.crumb a:hover { color: var(--accent); }
h1 { font-size: 14px; font-weight: 600; white-space: nowrap; }
#tool-controls { margin-left: auto; min-width: 0; }
#tool-controls:has(.edit-actions) { display: flex; flex: 1; align-items: center; }
main { overflow: auto; min-width: 0; font-size: 14px; }
#main-content:focus { outline: none; }
:global(#main-content:has(.status-bar) + footer) { display: none; }
footer { border-top: 1px solid var(--border); height: 32px; font-size: 12px; }

.local { margin-left: auto; gap: 6px; white-space: nowrap; }
.local svg { color: var(--color-success); }
.close { position: absolute; right: 8px; top: 7px; }
.skip-link { position: fixed; top: 6px; left: 8px; padding: 6px; background: var(--bg-elevated); z-index: 100; transform: translateY(-150%); }
.skip-link:focus { transform: none; }
@media (max-width: 860px) {
  .shell { grid-template-columns: minmax(0,1fr); }
  .sidebar { margin: 0; height: 100%; max-height: none; width: min(270px,85vw); }
  .sidebar::backdrop { background: #0007; }
  nav a { height: 39px; }
  header { gap: 6px; padding: 0 8px; }
  .crumb, .hint { display: none; }
}
</style>
