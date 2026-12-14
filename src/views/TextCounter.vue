<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCopy } from '@/composables/useCopy'

const text = ref('')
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
  { label: '不含空格', value: charactersWithoutWhitespace.value, note: '不计算空格和换行' },
  { label: '汉字', value: chineseCharacters.value, note: '中文汉字数量' },
  { label: '字母', value: letters.value, note: '英文字母数量' },
  { label: '数字', value: digits.value, note: '数字数量' },
  { label: '行数', value: lines.value, note: '文本所占行数' },
])
</script>

<template>
  <div class="text-counter">

    <p v-if="copyError" class="copy-error" role="alert">{{ copyError }}</p>
    <div class="viewer-body">
      <div class="counter-main">
        <div class="input-card">
          <div class="input-heading">
            <label for="counter-text">纯文本</label>
            <div class="input-actions">
              <button
                class="quiet-button"
                type="button"
                :disabled="previousText === null"
                @click="undo"
              >撤销</button>
              <button
                class="quiet-button"
                type="button"
                :disabled="!text"
                @click="copy(text)"
              >{{ justCopied ? '已复制' : '复制' }}</button>
              <button
                class="quiet-button"
                type="button"
                :disabled="!text"
                @click="clearText"
              >清空</button>
            </div>
          </div>
          <div class="tidy-actions">
            <button type="button" :disabled="!text" @click="collapseSpaces">合并多余空格</button>
            <button type="button" :disabled="!text" @click="removeBlankLines">删除空白行</button>
            <button type="button" :disabled="!text" @click="trimLines">清理行首尾</button>
            <button type="button" :disabled="!text" @click="removeDuplicateLines">删除重复行</button>
            <button type="button" :disabled="!text" @click="mergeLines">合并为一行</button>
          </div>
          <textarea
            id="counter-text" aria-label="文本内容"
            v-model="text"
            placeholder="在这里粘贴或输入需要统计的文字……"
            spellcheck="false"
            @input="previousText = null"
          ></textarea>
        </div>

        <div class="status-bar" aria-live="polite">
          <div v-for="item in stats" :key="item.label" class="stat" :title="item.note">
            <span class="stat-value">{{ item.value }}</span>
            <span class="stat-label">{{ item.label }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.text-counter,.counter-main,.input-card { display: flex; flex-direction: column; min-height: 0; }
.text-counter { height: 100%; }
.counter-main,.input-card { flex: 1; min-width: 0; }
.input-heading,.input-actions,.tidy-actions,.stat { display: flex; align-items: center; gap: 5px; }
.input-heading,.tidy-actions { padding: 5px 12px; font-size: 13px; color: var(--text-secondary); }
.input-heading { justify-content: space-between; border-bottom: 1px solid var(--border); }
.tidy-actions { order: 1; overflow-x: auto; flex: none; border-top: 1px solid var(--border); }
button { padding: 0 10px; height: 30px; border-radius: 4px; background: transparent; color: inherit; white-space: nowrap; }
button:hover:enabled { background: var(--tag-bg); color: var(--text-primary); }
button:disabled { opacity: .55; cursor: default; }
textarea { flex: 1; min-height: 0; resize: none; padding: 16px; border: none; background: transparent; color: var(--text-primary); line-height: 1.75; font-size: 16px; }
.stat { flex-direction: row-reverse; gap: 7px; }
.stat + .stat { border-left: 1px solid var(--border-strong); padding-left: 10px; }
.stat-value { color: var(--accent); }
@media (min-width: 1080px) {
  .input-card { display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto 1fr; }
  .input-heading { grid-column: 2; grid-row: 1; }
  .input-heading label { display: none; }
  .tidy-actions { grid-column: 1; grid-row: 1; border-top: none; border-bottom: 1px solid var(--border); }
  textarea { grid-column: 1/-1; min-width: 0; }
}
</style>
