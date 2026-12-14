<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useJsonStore } from '@/stores/jsonStore'
import { flattenJsonTree, type JsonTreeRow } from '@/utils/jsonTree'
import { highlightValue } from '@/utils/syntaxHighlight'

const store = useJsonStore()
const viewport = ref<HTMLElement>()
const expanded = ref(new Map<string, boolean>())
const depthLimit = ref(3)
const scrollTop = ref(0)
const viewportHeight = ref(600)
const rowHeight = 28
const overscan = 12
let observer: ResizeObserver | undefined

const rows = computed(() => store.isValid ? flattenJsonTree(store.parsedData, expanded.value, depthLimit.value) : [])
const start = computed(() => Math.min(Math.max(0, rows.value.length - 1), Math.max(0, Math.floor(scrollTop.value / rowHeight) - overscan)))
const visibleRows = computed(() => rows.value.slice(start.value, start.value + Math.ceil(viewportHeight.value / rowHeight) + overscan * 2))

function toggle(row: JsonTreeRow) {
  expanded.value.set(row.id, !row.expanded)
}
function onScroll() {
  scrollTop.value = viewport.value?.scrollTop ?? 0
}
function measure() {
  if (viewport.value?.clientHeight) viewportHeight.value = viewport.value.clientHeight
}
function resetTree(depth: number) {
  depthLimit.value = depth
  expanded.value = new Map()
  scrollTop.value = 0
  if (viewport.value) viewport.value.scrollTop = 0
}
watch(() => store.rawString, () => resetTree(depthLimit.value))
watch(() => rows.value.length, async () => {
  await nextTick()
  onScroll()
})
onMounted(() => {
  measure()
  observer = new ResizeObserver(measure)
  if (viewport.value) observer.observe(viewport.value)
})
onUnmounted(() => observer?.disconnect())
</script>

<template>
  <div class="tree-header">
    <span>结构</span>
    <button :disabled="!store.isValid" @click="resetTree(1)">收起下级</button>
    <button :disabled="!store.isValid" @click="resetTree(3)">展开三层</button>
    <button :disabled="!store.isValid" @click="resetTree(Infinity)">全部展开</button>
  </div>
  <div ref="viewport" class="json-tree" tabindex="0" aria-label="JSON 树形视图" @scroll.passive="onScroll">
    <div v-if="!store.hasContent" class="tree-empty">
      <p>解析后可在这里逐层查看字段</p>
    </div>
    <div v-else-if="store.error" class="tree-empty tree-error" role="alert">
      <div class="empty-label">解析错误</div>
      <p>第 {{ store.errorLine }} 行，第 {{ store.errorColumn }} 列：{{ store.error }}</p>
    </div>
    <div v-else-if="store.isValid" class="tree-content" :style="{ height: `${rows.length * rowHeight}px` }">
      <div :style="{ paddingTop: `${start * rowHeight}px` }">
        <div
          v-for="row in visibleRows"
          :key="row.id"
          class="tree-row"
          :style="{ paddingLeft: `${row.depth * 18}px` }"
        >
          <template v-if="row.closing">{{ Array.isArray(row.value) ? ']' : '}' }}</template>
          <template v-else-if="row.expandable">
            <button class="node-toggle" :aria-expanded="row.expanded" :aria-label="`${row.expanded ? '收起' : '展开'} ${row.key ?? '根节点'}`" @click="toggle(row)">
              <span class="expand-arrow" aria-hidden="true">{{ row.expanded ? '−' : '+' }}</span>
              <span v-if="row.key !== null" class="json-key">{{ JSON.stringify(row.key) }}: </span>
              <span>{{ Array.isArray(row.value) ? '[' : '{' }}{{ row.expanded ? '' : ' … ' + (Array.isArray(row.value) ? ']' : '}') }}</span>
              <span class="node-count">{{ row.count }} 项</span>
            </button>
          </template>
          <template v-else>
            <span v-if="row.key !== null" class="json-key">{{ JSON.stringify(row.key) }}: </span>
            <span v-html="highlightValue(row.value).html"></span>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tree-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  min-height: 43px;
  flex: none;
  padding: 6px 12px;
  border-bottom: 1px solid var(--border);
  color: var(--text-secondary);
  font-size: 13px;
}
.tree-header span { margin-right: auto; }
.tree-header button { background: transparent; color: inherit; height: 30px; padding: 0 8px; border-radius: 5px; }
.tree-header button:disabled { opacity: .55; cursor: default; }
.tree-header button:enabled:hover { background: var(--tag-bg); color: var(--text-primary); }
.json-tree { flex: 1; min-height: 0; padding: 16px 20px; overflow: auto; background: var(--bg-page); }
.tree-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100%; text-align: center; gap: 10px; padding: 24px; color: var(--text-muted); }
.tree-empty p { max-width: 420px; font-size: 14px; overflow-wrap: anywhere; }
.empty-label { font-size: 12px; border: 1px dashed var(--border); padding: 6px 16px; border-radius: 4px; }
.tree-error { color: var(--color-error); }
.tree-content { min-width: max-content; font-family: 'Cascadia Code', 'Consolas', monospace; font-size: 14px; }
.tree-row { height: 28px; line-height: 28px; white-space: pre; }
.tree-row:hover { background: var(--accent-light); }
.node-toggle { display: inline-flex; align-items: baseline; height: 28px; padding: 0; background: transparent; color: var(--text-primary); font: inherit; }
.expand-arrow { display: inline-block; width: 18px; color: var(--accent); }
.node-count { margin-left: 10px; color: var(--text-muted); font-size: 12px; }
</style>
