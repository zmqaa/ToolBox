<script setup lang="ts">
import { ref } from 'vue'
import JsonInput from '@/components/json/JsonInput.vue'
import JsonTree from '@/components/json/JsonTree.vue'
import JsonCompare from '@/components/json/JsonCompare.vue'
import StatusBar from '@/components/json/StatusBar.vue'

type JsonMode = 'view' | 'compare'

const mode = ref<JsonMode>('view')
const mobilePanel = ref<'input' | 'result'>('input')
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
    <div v-show="mode === 'view'" class="viewer-body">
      <div class="viewer-input-panel" :class="{ 'mobile-panel-hidden': mobilePanel !== 'input' }">
        <JsonInput />
      </div>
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
  width: 45%;
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
}

.viewer-tree-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

@media (max-width: 768px) {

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
