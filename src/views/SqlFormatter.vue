<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { useCopy } from '@/composables/useCopy'
import { useSqlStore } from '@/stores/sqlStore'
import type { KeywordCase } from '@/utils/sqlFormatter'

const store = useSqlStore()
const editor = ref<HTMLTextAreaElement>()
const mobilePanel = ref<'input' | 'result'>('input')

let debounceTimer: ReturnType<typeof setTimeout>

function onInput(e: Event) {
  const target = e.target as HTMLTextAreaElement
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    store.setRawString(target.value)
  }, 200)
}

function setCase(kc: KeywordCase) {
  store.setKeywordCase(kc)
}

const { copy, justCopied, copyError } = useCopy()
function clear() {
  clearTimeout(debounceTimer)
  store.clear()
}
function doCopy() {
  clearTimeout(debounceTimer)
  if (editor.value) store.setRawString(editor.value.value)
  if (store.isValid) void copy(store.formattedSql)
}
onUnmounted(() => clearTimeout(debounceTimer))
</script>

<template>
  <div class="sql-formatter">

    <p v-if="copyError" class="copy-error" role="alert">{{ copyError }}</p>
    <div class="mobile-panel-tabs" aria-label="整理区域">
      <button :aria-pressed="mobilePanel === 'input'" @click="mobilePanel = 'input'">输入</button>
      <button :aria-pressed="mobilePanel === 'result'" @click="mobilePanel = 'result'">结果</button>
    </div>
    <div class="viewer-body">
      <!-- 左侧输入 -->
      <div class="panel input-panel" :class="{ 'mobile-panel-hidden': mobilePanel !== 'input' }">
        <div class="panel-header">
          <span class="panel-label">输入</span>
          <div class="panel-actions">
            <button class="btn btn-ghost" @click="clear" :disabled="!store.hasContent">清空</button>
          </div>
        </div>
        <textarea
          ref="editor"
          aria-label="SQL 输入内容"
          class="sql-textarea"
          placeholder='在此粘贴 SQL 语句...

示例：
select u.id, u.name, o.amount from users u left join orders o on u.id = o.user_id where o.status = "paid" order by o.created_at desc limit 10;'
          :value="store.rawString"
          @input="onInput"
          spellcheck="false"
        ></textarea>
      </div>

      <!-- 右侧输出 -->
      <div class="panel output-panel" :class="{ 'mobile-panel-hidden': mobilePanel !== 'result' }">
        <div class="panel-header">
          <span class="panel-label">输出</span>
          <div class="panel-actions">
            <button class="btn btn-option" @click="store.toggleColumnWrap" :title="'切换字段排列方式'">
              {{ store.columnWrapLabel }}
            </button>
            <span class="action-sep"></span>
            <button
              :class="['btn btn-option', { active: store.keywordCase === 'upper' }]"
              @click="setCase('upper')"
            >大写</button>
            <button
              :class="['btn btn-option', { active: store.keywordCase === 'lower' }]"
              @click="setCase('lower')"
            >小写</button>
            <span class="action-sep"></span>
            <button
              :class="['btn btn-secondary', { 'btn-copied': justCopied }]"
              @click="doCopy"
              :disabled="!store.isValid"
            >{{ justCopied ? '已复制' : '复制' }}</button>
          </div>
        </div>
        <div class="sql-output" v-if="store.formattedSql">
          <pre><code>{{ store.formattedSql }}</code></pre>
        </div>
        <div v-else-if="!store.hasContent" class="output-empty">
          <div class="empty-label">格式化输出</div>
          <p>在左侧放入 SQL 内容，整理后的结果会显示在这里。</p>
        </div>
        <div v-else-if="store.error" class="output-error">
          <div class="error-label">格式化错误</div>
          <p>{{ store.error }}</p>
        </div>
      </div>
    </div>

    <!-- 状态栏 -->
    <div :class="['status-bar', { 'status-error': store.error }]">
      <template v-if="!store.hasContent">
        <span class="status-dot idle"></span>
        <span>准备好了，粘贴 SQL 内容后会自动整理</span>
      </template>
      <template v-else-if="store.error">
        <span class="status-dot err"></span>
        <span>{{ store.error }}</span>
      </template>
      <template v-else>
        <span class="status-dot ok"></span>
        <span class="status-chunk">关键词 {{ store.keywordCase === 'upper' ? '大写' : '小写' }}</span>
        <span class="status-sep">·</span>
        <span class="status-chunk">缩进 {{ store.indentSize }} 空格</span>
        <span class="status-sep">·</span>
        <span class="status-chunk">{{ store.columnWrapLabel }}</span>
      </template>
    </div>
  </div>
</template>

<style scoped>
.sql-formatter {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-page);
}

.viewer-body {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;
}

.panel {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.input-panel {
  width: 45%;
  border-right: 1px solid var(--border);
}

.output-panel {
  flex: 1;
}

.panel-header {
  padding: 10px 18px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 42px;
}

.panel-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  letter-spacing: 1px;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.panel-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.action-sep {
  width: 1px;
  height: 16px;
  background: var(--border);
  margin: 0 4px;
}

.sql-textarea {
  flex: 1;
  border: none;
  resize: none;
  padding: 18px;
  background: var(--bg-input);
  color: var(--text-primary);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 15px;
  line-height: 1.7;
  tab-size: 2;
  outline: none;
  transition: background 0.15s;
}

.sql-textarea:focus {
  background: var(--bg-input-focus);
}

.sql-textarea::placeholder {
  color: var(--text-muted);
}

.sql-output {
  flex: 1;
  padding: 20px;
  overflow: auto;
  background: var(--bg-page);
}

.sql-output pre {
  margin: 0;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 15px;
  line-height: 1.7;
  color: var(--text-primary);
  white-space: pre;
}

.sql-output pre code {
  font-family: inherit;
  font-size: inherit;
  line-height: inherit;
  color: inherit;
}

.output-empty,
.output-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  text-align: center;
  gap: 10px;
  padding: 40px;
}

.empty-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  letter-spacing: 1px;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  border: 1px dashed var(--border);
  padding: 6px 16px;
  border-radius: 4px;
}

.output-empty p {
  color: var(--text-secondary);
  font-size: 15px;
  max-width: 280px;
  line-height: 1.6;
}

.output-error {
  color: var(--color-error);
}

.error-label {
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 1px;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  border: 1px solid var(--color-error);
  padding: 6px 16px;
  border-radius: 4px;
  color: var(--color-error);
}

.output-error p {
  color: var(--color-error);
  font-size: 15px;
  max-width: 320px;
  line-height: 1.6;
}

/* 按钮 */
.btn {
  padding: 5px 12px;
  border-radius: 4px;
  font-size: 13px;
  font-weight: var(--font-weight-btn);
  transition: all 0.15s;
  font-family: inherit;
  cursor: pointer;
  border: none;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-option {
  background: transparent;
  color: var(--text-muted);
  border: 1px solid var(--border);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.btn-option:hover {
  color: var(--text-primary);
  border-color: var(--text-muted);
}

.btn-option.active {
  background: var(--accent);
  color: var(--text-on-accent);
  border-color: var(--accent);
}

.btn-secondary {
  background: var(--bg-card);
  color: var(--text-primary);
  border: 1px solid var(--border);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.btn-secondary:hover:not(:disabled) {
  background: var(--border);
}

.btn-ghost {
  background: transparent;
  color: var(--text-secondary);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.btn-ghost:hover:not(:disabled) {
  background: var(--bg-card);
  color: var(--color-error);
}

/* 状态栏 */

.status-error {
  color: var(--color-error);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-dot.idle { background: var(--text-muted); }
.status-dot.ok   { background: var(--color-success); }
.status-dot.err  { background: var(--color-error); }

.status-chunk {
  white-space: nowrap;
}

.status-sep {
  color: var(--border);
  user-select: none;
}

.btn-copied {
  background: var(--accent) !important;
  color: var(--text-on-accent) !important;
  border-color: var(--accent) !important;
}
@media (max-width: 768px) {
  .viewer-body { flex-direction: column; }
  .panel { flex: 1; min-height: 0; width: 100%; border-right: 0; }
  .panel-header { gap: 8px; flex-wrap: wrap; }
  .panel-actions { gap: 4px; }
  .sql-textarea { min-height: 0; }
  .status-bar { flex-shrink: 0; flex-wrap: wrap; }
}
</style>
