<script setup lang="ts">
import { ref } from 'vue'
import JsonInput from '@/components/json/JsonInput.vue'
import JsonTree from '@/components/json/JsonTree.vue'
import JsonCompare from '@/components/json/JsonCompare.vue'
import StatusBar from '@/components/json/StatusBar.vue'

type JsonMode = 'view' | 'compare'

const mode = ref<JsonMode>('view')
const mobilePanel = ref<'input' | 'result'>('input')
const split = ref(45)
const panels = ref<HTMLElement>()
function resize(percent: number) {
  split.value = Math.min(70, Math.max(30, Math.round(percent)))
}
function drag(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement
  if (!handle.hasPointerCapture(event.pointerId) || !panels.value) return
  const rect = panels.value.getBoundingClientRect()
  resize(100 * (event.clientX - rect.left) / rect.width)
}
function capture(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement
  if (event.button === 0) handle.setPointerCapture(event.pointerId)
}
</script>

<template>
  <div class="json-viewer">
    <Teleport to="#tool-controls">
      <div class="mode-switch" aria-label="JSON 工具模式">
        <button :aria-pressed="mode === 'view'" :class="{ active: mode === 'view' }" @click="mode = 'view'">
          查看
        </button>
        <button :aria-pressed="mode === 'compare'" :class="{ active: mode === 'compare' }" @click="mode = 'compare'">
          对比
        </button>
      </div>
    </Teleport>
    <div v-show="mode === 'view'" class="mobile-panel-tabs" aria-label="查看区域">
      <button :aria-pressed="mobilePanel === 'input'" @click="mobilePanel = 'input'">输入</button>
      <button :aria-pressed="mobilePanel === 'result'" @click="mobilePanel = 'result'">结果</button>
    </div>
    <div v-show="mode === 'view'" ref="panels" class="viewer-body" :style="{ '--split': split + '%' }">
      <div class="viewer-input-panel" :class="{ 'mobile-panel-hidden': mobilePanel !== 'input' }">
        <JsonInput />
      </div>
      <div
        class="splitter" tabindex="0" role="separator" aria-orientation="vertical"
        aria-label="输入区宽度" :aria-valuenow="split" :aria-valuemin="30" :aria-valuemax="70"
        title="拖动或按左右方向键调整宽度，双击恢复默认"
        @pointerdown="capture" @pointermove="drag" @dblclick="resize(45)"
        @keydown.left.prevent="resize(split - 5)" @keydown.right.prevent="resize(split + 5)"
        @keydown.enter.prevent="resize(45)"
      ></div>
      <div class="viewer-tree-panel" :class="{ 'mobile-panel-hidden': mobilePanel !== 'result' }">
        <JsonTree />
      </div>
    </div>
    <StatusBar v-show="mode === 'view'" />
    <JsonCompare v-show="mode === 'compare'" />
  </div>
</template>

<style scoped>
.json-viewer {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-page);
}

.mode-switch {
  display: flex;
  flex-shrink: 0;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--bg-input);
}

.mode-switch button {
  min-width: 58px;
  padding: 5px 13px;
  border-radius: 5px;
  background: transparent;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 600;
  transition: background 0.15s, color 0.15s, box-shadow 0.15s;
}

.mode-switch button:hover {
  color: var(--text-primary);
}

.mode-switch button.active {
  background: var(--accent-light);
  color: var(--accent);
  box-shadow: var(--shadow-sm);
}

.viewer-body {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
}

.viewer-input-panel {
  width: var(--split);
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.viewer-tree-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.splitter {
  position: relative;
  flex: 0 0 9px;
  margin: 0 -4px;
  cursor: col-resize;
  touch-action: none;
  user-select: none;
}
.splitter::after {
  content: '';
  position: absolute;
  inset: 0 4px;
  background: var(--border-strong);
}
.splitter:is(:hover, :active, :focus-visible)::after { inset: 0 3px; background: var(--accent); }

@media (max-width: 768px) {
  .splitter { display: none; }

  .viewer-body {
    overflow: auto;
    flex-direction: column;
  }

  .viewer-input-panel,
  .viewer-tree-panel {
    width: 100%;
    min-height: 0;
    flex: 1;
    border-right: 0;
  }

  .viewer-input-panel {
    border-bottom: 1px solid var(--border);
  }
}
</style>
