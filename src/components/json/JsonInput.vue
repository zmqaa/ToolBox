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
  if (store.isValid) void copy(store.rawString)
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
          title="复制输入框中的 JSON" @click="doCopy"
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
      placeholder="输入或粘贴 JSON"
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
  font-size: 13px;
  color: var(--text-secondary);
}

.input-textarea {
  min-height: 0;
  flex: 1;
  border: none;
  resize: none;
  padding: 18px;
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 15px;
  line-height: 1.7;
  tab-size: 2;
  outline: none;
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
  background: transparent;
  color: var(--text-secondary);
  transition: background 80ms, color 80ms;
}
.btn:disabled { opacity: .55; cursor: default; }
.btn-secondary:enabled:hover, .btn-ghost:enabled:hover { background: var(--tag-bg); color: var(--text-primary); }
.btn-ghost:enabled:hover { color: var(--color-error); }
.btn-copied { color: var(--color-success); }
</style>
