<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ToolIcon from '@/components/common/ToolIcon.vue'
import { useCopy } from '@/composables/useCopy'
import { formatSqlIn, parseIdColumn } from '@/utils/sqlIn'

const props = defineProps<{ text: string }>()
defineEmits<{ close: [] }>()
const quote = ref(false)
const dedupe = ref(false)
const prefix = ref(false)
const column = computed(() => parseIdColumn(props.text))
const duplicates = computed(() => column.value.values.length - column.value.unique.length)
const output = computed(() => formatSqlIn(column.value, quote.value, dedupe.value, prefix.value))
const { copy, copiedKey, copyError } = useCopy()
watch(output, () => { copyError.value = '' })
</script>

<template>
  <section aria-label="SQL IN 列表">
    <div class="options">
      <strong>SQL IN</strong>
      <span>{{ column.values.length }} 项<template v-if="duplicates"> · 重复 {{ duplicates }} 项</template></span>
      <label title="含前导零或非数字时自动加单引号">
        <input type="checkbox" :checked="quote || column.needsQuotes" :disabled="column.needsQuotes"
          @change="quote = !quote" />单引号{{ column.needsQuotes ? '（自动）' : '' }}
      </label>
      <label><input type="checkbox" v-model="dedupe" />去重</label>
      <label><input type="checkbox" v-model="prefix" />带 IN</label>
      <button class="copy" :disabled="!output" @click="copy(output, output)">
        {{ copiedKey === output ? '已复制' : '复制结果' }}
      </button>
      <button class="icon-button" aria-label="关闭 SQL IN" @click="$emit('close')"><ToolIcon name="close" /></button>
    </div>
    <textarea readonly aria-label="SQL IN 结果" :value="output" spellcheck="false"
      placeholder="在上方粘贴一列 ID，每行一个，例如 101、102，将生成 (101, 102)"></textarea>
    <p v-if="copyError" class="copy-error" role="alert">{{ copyError }}</p>
  </section>
</template>

<style scoped>
section { flex: none; max-height: 45%; overflow: auto; border-top: 1px solid var(--border-strong); }
.options, label { display: flex; align-items: center; }
.options {
  flex-wrap: wrap;
  gap: 4px 16px;
  padding: 5px 12px;
  background: var(--bg-header);
  border-bottom: 1px solid var(--border);
  font-size: 13px;
}
span { color: var(--text-muted); font-variant-numeric: tabular-nums; }
label { gap: 6px; cursor: pointer; color: var(--text-secondary); min-height: 30px; }
input { accent-color: var(--primary); }
.copy { margin-left: auto; padding: 0 12px; height: 30px; background: var(--primary); color: white; border-radius: 5px; }
.copy:enabled:hover { background: var(--primary-hover); }
.copy:disabled { opacity: .5; cursor: default; }
textarea {
  display: block;
  width: 100%;
  height: clamp(88px, 16dvh, 220px);
  padding: 12px clamp(14px, 2vw, 30px);
  resize: none;
  line-height: 1.7;
  border: none;
  background: var(--bg-input);
  color: var(--text-primary);
}
textarea::placeholder { color: var(--text-muted); }
@media (max-width: 600px) {
  .options { gap: 2px 10px; }
  label { order: 1; }
  .options::after { content: ''; flex-basis: 100%; }
}
</style>
