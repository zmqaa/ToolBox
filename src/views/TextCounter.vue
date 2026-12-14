<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import SqlInPanel from '@/components/SqlInPanel.vue'
import { useCopy } from '@/composables/useCopy'

const text = ref('')
const selected = ref(0)
const sqlOpen = ref(false)
const narrow = window.matchMedia('(max-width: 1200px)')
const stackTools = ref(narrow.matches)
function updateLayout() { stackTools.value = narrow.matches }
narrow.addEventListener('change', updateLayout)
onUnmounted(() => narrow.removeEventListener('change', updateLayout))

function updateSelection(event: Event) {
  const input = event.target as HTMLTextAreaElement
  selected.value = Array.from(input.value.slice(input.selectionStart, input.selectionEnd)).length
}
watch(text, () => { selected.value = 0 })
const previousText = ref<string | null>(null)
const { copy, justCopied, copyError } = useCopy()

function applyChange(nextText: string) {
  if (nextText === text.value) return
  previousText.value = text.value
  text.value = nextText
}

function collapseSpaces() {
  applyChange(text.value.replace(/[^\S\r\n]+/g, ' '))
}

function removeBlankLines() {
  applyChange(text.value.split(/\r\n|\r|\n/).filter((line) => line.trim()).join('\n'))
}

function trimLines() {
  applyChange(text.value.split(/\r\n|\r|\n/).map((line) => line.trim()).join('\n'))
}

function removeDuplicateLines() {
  const seen = new Set<string>()
  applyChange(text.value.split(/\r\n|\r|\n/).filter((line) => {
    if (seen.has(line)) return false
    seen.add(line)
    return true
  }).join('\n'))
}

function mergeLines() {
  applyChange(text.value.split(/\r\n|\r|\n/).map((line) => line.trim()).filter(Boolean).join(' '))
}

function clearText() {
  applyChange('')
}

function undo() {
  if (previousText.value === null) return
  text.value = previousText.value
  previousText.value = null
}

const characters = computed(() => Array.from(text.value).length)
const charactersWithoutWhitespace = computed(() => Array.from(text.value.replace(/\s/g, '')).length)
const chineseCharacters = computed(() => (
  text.value.match(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g)?.length ?? 0
))
const letters = computed(() => text.value.match(/[a-z]/gi)?.length ?? 0)
const digits = computed(() => text.value.match(/\d/g)?.length ?? 0)
const lines = computed(() => text.value.length === 0 ? 0 : text.value.split(/\r\n|\r|\n/).length)

const stats = computed(() => [
  { label: '总字符数', value: characters.value, note: '包含空格和换行' },
  { label: '不含空白', value: charactersWithoutWhitespace.value, note: '不计算空格、制表符和换行等空白字符' },
  { label: '汉字', value: chineseCharacters.value, note: '中文汉字数量' },
  { label: '字母', value: letters.value, note: '英文字母数量' },
  { label: '数字', value: digits.value, note: '数字数量' },
  { label: '行数', value: lines.value, note: '文本所占行数' },
])
</script>

<template>
  <div class="text-counter">
    <Teleport to="#tool-controls" :disabled="stackTools">
      <div class="tidy-actions">
        <button type="button" :aria-pressed="sqlOpen" title="将一列 ID 转为 MySQL IN 列表" @click="sqlOpen = !sqlOpen">SQL IN</button>
        <button type="button" :disabled="!text" @click="collapseSpaces">合并多余空格</button>
        <button type="button" :disabled="!text" @click="removeBlankLines">删除空白行</button>
        <button type="button" :disabled="!text" @click="trimLines">清理行首尾</button>
        <button type="button" :disabled="!text" @click="removeDuplicateLines">删除重复行</button>
        <button type="button" :disabled="!text" @click="mergeLines">合并为一行</button>
      </div>
    </Teleport>
    <Teleport to="#tool-controls">
      <div class="edit-actions">
        <button :disabled="previousText === null" title="撤销上一次整理或清空" @click="undo">撤销</button>
        <button :disabled="!text" @click="copy(text)">{{ justCopied ? '已复制' : sqlOpen ? '复制原文' : '复制' }}</button>
        <button class="clear" :disabled="!text" @click="clearText">清空</button>
      </div>
    </Teleport>
    <p v-if="copyError" class="copy-error" role="alert">{{ copyError }}</p>
    <textarea
      aria-label="文本内容"
      v-model="text"
      placeholder="输入或粘贴文本，字数会实时显示在下方"
      spellcheck="false"
      @input="previousText = null"
      @selectionchange="updateSelection"
      @select="updateSelection"
      @keyup="updateSelection"
      @pointerup="updateSelection"
    ></textarea>
    <SqlInPanel v-if="sqlOpen" :text="text" @close="sqlOpen = false" />
    <div class="status-bar" aria-live="polite">
      <span v-for="item in stats" :key="item.label" class="stat" :title="item.note">
        {{ item.label }} <strong>{{ item.value.toLocaleString() }}</strong>
      </span>
      <span v-if="selected" class="selection">已选 {{ selected.toLocaleString() }} 字符</span>
    </div>
  </div>
</template>

<style scoped>
.text-counter { display: flex; flex-direction: column; height: 100%; }
.tidy-actions, .edit-actions { display: flex; gap: 2px; align-items: center; }
.edit-actions { order: 1; margin-left: auto; }
.tidy-actions { margin-left: 6px; padding-left: 12px; border-left: 1px solid var(--border-strong); }
.text-counter .tidy-actions {
  flex: none;
  flex-wrap: wrap;
  margin: 0;
  padding: 4px 8px;
  border: none;
  border-bottom: 1px solid var(--border);
  background: var(--bg-header);
}
button {
  height: 30px;
  padding: 0 9px;
  border-radius: 5px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  white-space: nowrap;
  transition: background 80ms, color 80ms;
}
button[aria-pressed="true"] { background: var(--accent-light); color: var(--accent); }
button:hover:enabled { background: var(--tag-bg); color: var(--text-primary); }
.clear:hover:enabled { color: var(--color-error); }
button:disabled { color: var(--text-muted); opacity: .75; cursor: default; }
textarea {
  flex: 1;
  min-height: 0;
  resize: none;
  padding: 18px clamp(14px, 2vw, 30px);
  border: none;
  background: transparent;
  color: var(--text-primary);
  font-family: inherit;
  line-height: 1.8;
  font-size: 16px;
}
textarea::placeholder { color: var(--text-muted); }
.stat { display: flex; gap: 6px; white-space: nowrap; }
.stat + .stat { border-left: 1px solid var(--border-strong); padding-left: 10px; }
.stat strong { color: var(--text-primary); font-weight: 500; }
.stat:first-child strong, .selection { color: var(--accent); }
.selection { margin-left: auto; }
@media (max-width: 600px) {
  button { padding: 0 6px; height: 36px; }
  .status-bar { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
  .stat + .stat { padding: 0; border: none; }
  .selection { grid-column: 1/-1; margin: 0; }
}
</style>
