<script setup lang="ts">
import { ref } from 'vue'
import JsonInput from '@/components/json/JsonInput.vue'
import JsonTree from '@/components/json/JsonTree.vue'
import JsonCompare from '@/components/json/JsonCompare.vue'
import StatusBar from '@/components/json/StatusBar.vue'

type JsonMode = 'view' | 'compare'

const mode = ref<JsonMode>('view')
</script>

<template>
  <div class="json-viewer">
    <div class="viewer-header">
      <div class="viewer-heading">
        <h2>JSON 查看器</h2>
        <span class="viewer-desc">
          {{
            mode === 'view'
              ? '粘贴 JSON 文本并浏览树形结构'
              : '比较两份 JSON 的结构和内容差异'
          }}
        </span>
      </div>
      <div class="mode-switch" aria-label="JSON 工具模式">
        <button :class="{ active: mode === 'view' }" @click="mode = 'view'">
          查看
        </button>
        <button :class="{ active: mode === 'compare' }" @click="mode = 'compare'">
          对比
        </button>
      </div>
    </div>
    <div v-show="mode === 'view'" class="viewer-body">
      <div class="viewer-input-panel">
        <JsonInput />
      </div>
      <div class="viewer-tree-panel">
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
  height: calc(100vh - 56px);
  background: var(--bg-page);
}

.viewer-header {
  padding: 12px 24px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-card);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.viewer-heading {
  display: flex;
  align-items: baseline;
  min-width: 0;
  gap: 14px;
}

.viewer-header h2 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.viewer-desc {
  font-size: 13px;
  color: var(--text-muted);
}

.mode-switch {
  display: flex;
  flex-shrink: 0;
  padding: 3px;
  border: 1px solid var(--border);
  border-radius: 8px;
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
  background: var(--bg-elevated);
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
  .viewer-header {
    align-items: flex-start;
    padding: 10px 16px;
  }

  .viewer-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 1px;
  }

  .viewer-desc {
    display: none;
  }

  .viewer-body {
    overflow: auto;
    flex-direction: column;
  }

  .viewer-input-panel,
  .viewer-tree-panel {
    width: 100%;
    min-height: 360px;
    border-right: 0;
  }

  .viewer-input-panel {
    border-bottom: 1px solid var(--border);
  }
}
</style>
