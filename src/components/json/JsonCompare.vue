<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatJson, parseJson } from '@/utils/jsonParser'
import {
  diffJson,
  displayJsonValue,
  type JsonDiffType,
} from '@/utils/jsonDiff'

type DiffFilter = 'all' | JsonDiffType

const originalText = ref('')
const updatedText = ref('')
const activeFilter = ref<DiffFilter>('all')
const mobilePanel = ref<'input' | 'result'>('input')

const originalResult = computed(() =>
  originalText.value.trim() ? parseJson(originalText.value) : null,
)
const updatedResult = computed(() =>
  updatedText.value.trim() ? parseJson(updatedText.value) : null,
)

const bothValid = computed(
  () => originalResult.value?.success === true && updatedResult.value?.success === true,
)

const differences = computed(() => {
  if (!originalResult.value?.success || !updatedResult.value?.success) return []
  return diffJson(originalResult.value.data, updatedResult.value.data)
})

const counts = computed(() => ({
  added: differences.value.filter((item) => item.type === 'added').length,
  removed: differences.value.filter((item) => item.type === 'removed').length,
  changed: differences.value.filter((item) => item.type === 'changed').length,
}))

const visibleDifferences = computed(() => {
  if (activeFilter.value === 'all') return differences.value
  return differences.value.filter((item) => item.type === activeFilter.value)
})

const filters: { value: DiffFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'added', label: '新增' },
  { value: 'removed', label: '删除' },
  { value: 'changed', label: '修改' },
]

const typeLabels: Record<JsonDiffType, string> = {
  added: '新增',
  removed: '删除',
  changed: '修改',
}

function formatBoth() {
  const formattedOriginal = formatJson(originalText.value)
  const formattedUpdated = formatJson(updatedText.value)
  if (formattedOriginal) originalText.value = formattedOriginal
  if (formattedUpdated) updatedText.value = formattedUpdated
}

function swapSides() {
  const original = originalText.value
  originalText.value = updatedText.value
  updatedText.value = original
}

function clearBoth() {
  originalText.value = ''
  updatedText.value = ''
  activeFilter.value = 'all'
}

function errorText(result: typeof originalResult.value): string {
  if (!result || result.success) return ''
  return `第 ${result.line} 行，第 ${result.column} 列：${result.error}`
}
</script>

<template>
  <div class="json-compare">
    <div class="compare-toolbar">

      <div class="toolbar-actions">
        <button class="toolbar-button" :disabled="!originalText && !updatedText" @click="formatBoth">
          格式化两侧
        </button>
        <button class="toolbar-button" :disabled="!originalText && !updatedText" @click="swapSides">
          交换
        </button>
        <button class="toolbar-button danger" :disabled="!originalText && !updatedText" @click="clearBoth">
          清空
        </button>
      </div>
    </div>

    <div class="mobile-panel-tabs" aria-label="对比区域">
      <button :aria-pressed="mobilePanel === 'input'" @click="mobilePanel = 'input'">输入</button>
      <button :aria-pressed="mobilePanel === 'result'" @click="mobilePanel = 'result'">对比结果</button>
    </div>
    <div class="compare-inputs" :class="{ 'mobile-panel-hidden': mobilePanel !== 'input' }">
      <section class="compare-editor">
        <div class="editor-header">
          <span class="editor-title">原始 JSON</span>
          <span
            v-if="originalResult"
            :class="['editor-state', originalResult.success ? 'valid' : 'invalid']"
          >
            {{ originalResult.success ? '格式正确' : '格式错误' }}
          </span>
        </div>
        <textarea
          aria-label="原始 JSON 内容"
          v-model="originalText"
          class="compare-textarea"
          placeholder='粘贴原始 JSON，例如 {"status":"old"}'
          spellcheck="false"
        ></textarea>
        <div v-if="originalResult && !originalResult.success" class="editor-error">
          {{ errorText(originalResult) }}
        </div>
      </section>

      <section class="compare-editor">
        <div class="editor-header">
          <span class="editor-title">新 JSON</span>
          <span
            v-if="updatedResult"
            :class="['editor-state', updatedResult.success ? 'valid' : 'invalid']"
          >
            {{ updatedResult.success ? '格式正确' : '格式错误' }}
          </span>
        </div>
        <textarea
          aria-label="新 JSON 内容"
          v-model="updatedText"
          class="compare-textarea"
          placeholder='粘贴新 JSON，例如 {"status":"new"}'
          spellcheck="false"
        ></textarea>
        <div v-if="updatedResult && !updatedResult.success" class="editor-error">
          {{ errorText(updatedResult) }}
        </div>
      </section>
    </div>

    <section class="diff-panel" :class="{ 'mobile-panel-hidden': mobilePanel !== 'result' }">
      <div class="diff-toolbar">
        <div class="diff-heading">
          <span class="diff-title">结构差异</span>
          <span v-if="bothValid" class="diff-total">{{ differences.length }} 处</span>
        </div>
        <div v-if="bothValid" class="diff-filters">
          <button
            v-for="filter in filters"
            :key="filter.value"
            :class="['filter-button', { active: activeFilter === filter.value }]"
            @click="activeFilter = filter.value"
          >
            {{ filter.label }}
            <span class="filter-count">
              {{
                filter.value === 'all'
                  ? differences.length
                  : counts[filter.value]
              }}
            </span>
          </button>
        </div>
      </div>

      <div v-if="!originalText.trim() || !updatedText.trim()" class="diff-empty">
        <span class="empty-title">等待两份 JSON</span>
        <p>在上方分别粘贴原始 JSON 和新 JSON，差异会自动显示在这里。</p>
      </div>
      <div v-else-if="!bothValid" class="diff-empty invalid">
        <span class="empty-title">暂时无法比较</span>
        <p>请先修正输入框中的 JSON 格式错误。</p>
      </div>
      <div v-else-if="differences.length === 0" class="diff-empty success">
        <span class="empty-title">两份 JSON 结构与内容一致</span>
        <p>空格、缩进和对象字段顺序不会影响比较结果。</p>
      </div>
      <div v-else-if="visibleDifferences.length === 0" class="diff-empty">
        <span class="empty-title">此分类没有差异</span>
        <p>可以切换其他分类继续查看。</p>
      </div>
      <div v-else class="diff-table">
        <div class="diff-table-head">
          <span>类型</span>
          <span>JSON 路径</span>
          <span>原始值</span>
          <span>新值</span>
        </div>
        <div
          v-for="item in visibleDifferences"
          :key="`${item.type}:${item.path}`"
          :class="['diff-row', `diff-${item.type}`]"
        >
          <span class="diff-type">{{ typeLabels[item.type] }}</span>
          <code class="diff-path" :title="item.path">{{ item.path }}</code>
          <code class="diff-value before" :title="displayJsonValue(item.before)">
            {{ displayJsonValue(item.before) }}
          </code>
          <code class="diff-value after" :title="displayJsonValue(item.after)">
            {{ displayJsonValue(item.after) }}
          </code>
        </div>
      </div>
    </section>
    <div class="status-bar">
      <span v-if="bothValid">共 {{ differences.length }} 处差异</span>
      <span v-else>按结构比较，忽略对象字段顺序，数组按索引比较</span>
    </div>
  </div>
</template>

<style scoped>
.json-compare {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-page);
}

.compare-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-card);
}

.compare-note {
  color: var(--text-muted);
  font-size: 12px;
}

.toolbar-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.toolbar-button {
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-input);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
}

.toolbar-button:hover:not(:disabled) {
  border-color: var(--accent);
  background: var(--accent-light);
  color: var(--text-primary);
}

.toolbar-button.danger:hover:not(:disabled) {
  border-color: var(--color-error);
  color: var(--color-error);
}

.toolbar-button:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

.compare-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  flex: 0 0 58%;
  min-height: 210px;
  border-bottom: 1px solid var(--border);
}

.compare-editor {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  background: var(--bg-input);
}

.compare-editor:first-child {
  border-right: 1px solid var(--border);
}

.editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-card);
}

.editor-title {
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 700;
}

.editor-state {
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
}

.editor-state.valid {
  background: color-mix(in srgb, var(--color-success) 12%, transparent);
  color: var(--color-success);
}

.editor-state.invalid {
  background: color-mix(in srgb, var(--color-error) 12%, transparent);
  color: var(--color-error);
}

.compare-textarea {
  width: 100%;
  min-height: 0;
  flex: 1;
  resize: none;
  padding: 14px 16px;
  border: 0;
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 15px;
  line-height: 1.65;
  tab-size: 2;
}

.compare-textarea:focus {
  background: var(--bg-input-focus);
}

.compare-textarea::placeholder {
  color: var(--text-muted);
}

.editor-error {
  overflow: hidden;
  padding: 6px 16px;
  border-top: 1px solid var(--border);
  color: var(--color-error);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.diff-panel {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.diff-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-card);
}

.diff-heading {
  display: flex;
  align-items: center;
  gap: 8px;
}

.diff-title {
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 700;
}

.diff-total {
  color: var(--text-muted);
  font-size: 12px;
}

.diff-filters {
  display: flex;
  gap: 5px;
}

.filter-button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  font-size: 12px;
}

.filter-button:hover,
.filter-button.active {
  background: var(--accent-light);
  color: var(--text-primary);
}

.filter-button.active {
  box-shadow: inset 0 0 0 1px var(--accent);
}

.filter-count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--bg-elevated);
  text-align: center;
}

.diff-empty {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 8px;
  padding: 36px;
  color: var(--text-muted);
  text-align: center;
}

.empty-title {
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 700;
}

.diff-empty p {
  max-width: 440px;
  font-size: 13px;
}

.diff-empty.invalid .empty-title {
  color: var(--color-error);
}

.diff-empty.success .empty-title {
  color: var(--color-success);
}

.diff-table {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.diff-table-head,
.diff-row {
  display: grid;
  grid-template-columns: 64px minmax(170px, 0.8fr) minmax(180px, 1fr) minmax(180px, 1fr);
  min-width: 760px;
  align-items: center;
}

.diff-table-head {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 7px 14px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-elevated);
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 700;
}

.diff-row {
  min-height: 42px;
  padding: 7px 14px;
  border-bottom: 1px solid var(--border);
  font-size: 12px;
}

.diff-row:hover {
  background: var(--bg-elevated);
}

.diff-type {
  width: max-content;
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
}

.diff-added .diff-type {
  background: color-mix(in srgb, var(--color-success) 14%, transparent);
  color: var(--color-success);
}

.diff-removed .diff-type {
  background: color-mix(in srgb, var(--color-error) 14%, transparent);
  color: var(--color-error);
}

.diff-changed .diff-type {
  background: color-mix(in srgb, var(--color-warning) 14%, transparent);
  color: var(--color-warning);
}

.diff-path,
.diff-value {
  min-width: 0;
  overflow: hidden;
  padding-right: 18px;
  color: var(--text-secondary);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.diff-path {
  color: var(--accent);
}

.diff-value.before {
  color: color-mix(in srgb, var(--color-error) 78%, var(--text-primary));
}

.diff-value.after {
  color: color-mix(in srgb, var(--color-success) 78%, var(--text-primary));
}

@media (max-width: 768px) {
  .compare-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .toolbar-actions {
    width: 100%;
  }

  .toolbar-button {
    flex: 1;
  }

  .compare-inputs {
    grid-template-columns: 1fr;
    flex: 1;
    overflow: auto;
  }

  .compare-editor {
    min-height: 180px;
  }

  .compare-editor:first-child {
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }

  .diff-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .diff-filters {
    width: 100%;
    overflow-x: auto;
  }
}
</style>
