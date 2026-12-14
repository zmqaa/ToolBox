<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { useCopy } from '@/composables/useCopy'
import { useJsonStore } from '@/stores/jsonStore'

const store = useJsonStore()
const editor = ref<HTMLTextAreaElement>()

let debounceTimer: ReturnType<typeof setTimeout>

function onInput(e: Event) {
  const target = e.target as HTMLTextAreaElement
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    store.setRawString(target.value)
  }, 150)
}

const { copy, justCopied, copyError } = useCopy()
function syncInput() {
  clearTimeout(debounceTimer)
  if (editor.value) store.setRawString(editor.value.value)
}
function doFormat() { syncInput(); store.doFormat() }
function doMinify() { syncInput(); store.doMinify() }
function clear() { clearTimeout(debounceTimer); store.clear() }
function doCopy() {
  syncInput()
  if (store.isValid) void copy(store.formattedJson)
}
onUnmounted(() => clearTimeout(debounceTimer))
</script>

<template>
  <div class="json-input">
    <div class="input-header">
      <span class="input-label">输入</span>
      <div class="input-actions">
        <button class="btn btn-primary" @click="doFormat" :disabled="!store.hasContent">
          格式化
        </button>
        <button class="btn btn-secondary" @click="doMinify" :disabled="!store.hasContent">
          压缩
        </button>
        <button
          :class="['btn btn-secondary', { 'btn-copied': justCopied }]"
          @click="doCopy"
          :disabled="!store.isValid"
        >{{ justCopied ? '已复制' : '复制' }}</button>
        <button class="btn btn-ghost" @click="clear" :disabled="!store.hasContent">
          清空
        </button>
      </div>
    </div>
    <textarea
      ref="editor"
      aria-label="JSON 输入内容"
      class="input-textarea"
      placeholder='在此粘贴 JSON 文本...

示例：
{"name": "hello", "items": [1, 2, 3]}'
      :value="store.rawString"
      @input="onInput"
      spellcheck="false"
    ></textarea>
    <p v-if="copyError" class="copy-error" role="alert">{{ copyError }}</p>
  </div>
</template>

<style scoped>
.json-input {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-page);
}

.input-header {
  padding: 12px 18px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.input-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  letter-spacing: 1px;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.input-textarea {
  min-height: 0;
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

.input-textarea:focus {
  background: var(--bg-input-focus);
}

.input-textarea::placeholder {
  color: var(--text-muted);
}

.input-actions {
  display: flex;
  gap: 8px;

  flex-wrap: wrap;
}

.btn {
  padding: 7px 16px;
  border-radius: 4px;
  font-size: 14px;
  font-weight: var(--font-weight-btn);
  transition: all 0.15s;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--accent);
  color: var(--text-on-accent);
}

.btn-primary:hover:not(:disabled) {
  background: var(--accent-hover);
}

.btn-secondary {
  background: var(--bg-card);
  color: var(--text-primary);
  border: 1px solid var(--border);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--border);
}

.btn-ghost {
  background: transparent;
  color: var(--text-secondary);
}

.btn-ghost:hover:not(:disabled) {
  background: var(--bg-card);
  color: var(--color-error);
}

.btn-copied {
  background: var(--accent);
  color: var(--text-on-accent);
  border-color: var(--accent);
}
</style>
