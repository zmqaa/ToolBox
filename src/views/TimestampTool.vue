<script setup lang="ts">
import { onUnmounted } from 'vue'
import { useCopy } from '@/composables/useCopy'
import { useTimestampStore } from '@/stores/timestampStore'
import { PRECISION_LABELS } from '@/utils/timestamp'
import type { Precision } from '@/utils/timestamp'

const store = useTimestampStore()

const localTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone
const precisions: Precision[] = ['second', 'minute', 'hour', 'day', 'month']

let debounceTimer: ReturnType<typeof setTimeout>

function onInput(e: Event) {
  const target = e.target as HTMLInputElement
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    store.setInput(target.value)
  }, 200)
}

const { copy, copiedKey, copyError } = useCopy()
function setNow() { clearTimeout(debounceTimer); store.setNow() }
function clear() { clearTimeout(debounceTimer); store.clear() }
function doCopy(text: string | number, key: string) {
  void copy(String(text), key)
}
onUnmounted(() => clearTimeout(debounceTimer))
</script>

<template>
  <div class="timestamp-tool">

    <p v-if="copyError" class="copy-error" role="alert">{{ copyError }}</p>
    <div class="viewer-body">
      <div class="ts-main">
        <!-- 输入区 -->
        <div class="ts-input-row">
          <div class="ts-input-wrap">
            <input
              type="text"
              class="ts-input" aria-label="时间戳或日期"
              placeholder="输入时间戳（如 1717926400）或日期（如 2026-05-01）..."
              :value="store.inputText"
              @input="onInput"
              spellcheck="false"
            />
            <button class="btn btn-now" @click="setNow" title="填入当前时间戳">
              现在
            </button>
            <button class="btn btn-ghost" @click="clear" :disabled="!store.hasInput && !store.hasResult">
              清空
            </button>
          </div>
        </div>

        <p class="time-note">无时区日期按本地时区 {{ localTimezone }} 解释；ISO 8601 输出使用 UTC。</p>

        <!-- 结果区 -->
        <div class="ts-result" v-if="store.hasResult">
          <!-- 精度选择 -->
          <div class="precision-bar">
            <span class="precision-label">精度</span>
            <div class="precision-btns">
              <button
                v-for="p in precisions"
                :key="p"
                :class="['btn btn-precision', { active: store.precision === p }]"
                @click="store.setPrecision(p)"
              >{{ PRECISION_LABELS[p] }}</button>
            </div>
            <span class="source-hint">{{ store.result!.sourceType }}</span>
          </div>

          <div class="result-card">
            <div class="result-row">
              <span class="result-label">Unix 秒</span>
              <code class="result-value">{{ store.result!.unixSeconds }}</code>
              <button class="btn-copy" @click="doCopy(store.result!.unixSeconds, 'field-1')" :title="copiedKey === 'field-1' ? '已复制' : '复制'">{{ copiedKey === 'field-1' ? '已复制' : '复制' }}</button>
            </div>
            <div class="result-row">
              <span class="result-label">Unix 毫秒</span>
              <code class="result-value">{{ store.result!.unixMilliseconds }}</code>
              <button class="btn-copy" @click="doCopy(store.result!.unixMilliseconds, 'field-2')" :title="copiedKey === 'field-2' ? '已复制' : '复制'">{{ copiedKey === 'field-2' ? '已复制' : '复制' }}</button>
            </div>
            <div class="result-divider"></div>
            <div class="result-row">
              <span class="result-label">ISO 8601</span>
              <code class="result-value">{{ store.formattedISO }}</code>
              <button class="btn-copy" @click="doCopy(store.formattedISO, 'field-3')" :title="copiedKey === 'field-3' ? '已复制' : '复制'">{{ copiedKey === 'field-3' ? '已复制' : '复制' }}</button>
            </div>
            <div class="result-row">
              <span class="result-label">本地时间</span>
              <code class="result-value highlight">{{ store.formattedLocal }}</code>
              <button class="btn-copy" @click="doCopy(store.formattedLocal, 'field-4')" :title="copiedKey === 'field-4' ? '已复制' : '复制'">{{ copiedKey === 'field-4' ? '已复制' : '复制' }}</button>
            </div>
            <div class="result-row">
              <span class="result-label">UTC 时间</span>
              <code class="result-value utc">{{ store.result!.utcString }}</code>
              <button class="btn-copy" @click="doCopy(store.result!.utcString, 'field-5')" :title="copiedKey === 'field-5' ? '已复制' : '复制'">{{ copiedKey === 'field-5' ? '已复制' : '复制' }}</button>
            </div>
            <div class="result-divider"></div>
            <div class="result-row">
              <span class="result-label">相对时间</span>
              <code class="result-value relative">{{ store.result!.relative }}</code>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <div class="ts-empty" v-else-if="!store.hasInput">
          <p>输入时间数字或日期，系统会自动识别并转换</p>
          <div class="empty-hints">
            <span>支持格式：</span>
            <code>1717926400</code>
            <code>1717926400000</code>
            <code>20260501</code>
            <code>2026-05-01</code>
            <code>2026/05/01 12:00</code>
          </div>
        </div>

        <!-- 错误 -->
        <div class="ts-empty ts-error" v-else-if="store.result && !store.result.success">
          <p>{{ store.result.error }}</p>
        </div>
      </div>
    </div>

    <!-- 状态栏 -->
    <div :class="['status-bar', { 'status-error': store.result && !store.result.success }]">
      <template v-if="!store.hasInput && !store.hasResult">
        <span class="status-dot idle"></span>
        <span>当前时间数字是 {{ Math.floor(Date.now() / 1000) }}，点击「现在」可以快速填入</span>
      </template>
      <template v-else-if="store.hasResult">
        <span class="status-dot ok"></span>
        <span class="status-chunk">{{ store.result!.sourceType }}</span>
        <span class="status-sep">·</span>
        <span class="status-chunk">精度 {{ PRECISION_LABELS[store.precision] }}</span>
        <span class="status-sep">·</span>
        <span class="status-chunk">{{ store.result!.relative }}</span>
      </template>
      <template v-else-if="store.result && !store.result.success">
        <span class="status-dot err"></span>
        <span>{{ store.result.error }}</span>
      </template>
    </div>
  </div>
</template>

<style scoped>
.timestamp-tool {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-page);
}

.viewer-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.ts-main {
  width: 100%;
  max-width: 840px;
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: auto;
}

/* 输入行 */
.ts-input-row {
  display: flex;
}

.ts-input-wrap {
  display: flex;
  width: 100%;
  gap: 8px;
}

.ts-input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-input);
  color: var(--text-primary);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 15px;
  outline: none;
  transition: border-color 0.15s, background 0.15s;
}

.ts-input:focus {
  border-color: var(--accent);
  background: var(--bg-input-focus);
}

.ts-input::placeholder {
  color: var(--text-muted);
  font-size: 14px;
}

/* 精度栏 */
.precision-bar {
  display: flex;
  align-items: center;
  gap: 12px;
}

.precision-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.precision-btns {
  display: flex;
  gap: 4px;
}

.source-hint {
  margin-left: auto;
  font-size: 12px;
  color: var(--text-muted);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

/* 结果卡片 */
.result-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 4px 0;
  box-shadow: var(--shadow-sm);
}

.result-row {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  gap: 14px;
}

.result-label {
  width: 88px;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.result-value {
  flex: 1;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 14px;
  color: var(--text-primary);
  padding: 2px 0;
  word-break: break-all;
}

.result-value.highlight {
  color: var(--accent);
  font-weight: 600;
  font-size: 15px;
}

.result-value.utc {
  font-size: 13px;
}

.result-value.relative {
  color: var(--accent);
  font-weight: 600;
}

.result-divider {
  height: 1px;
  background: var(--border);
  margin: 2px 18px;
}

.btn-copy {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 13px;
  padding: 3px 6px;
  border-radius: 4px;
  opacity: 0.4;
  transition: opacity 0.15s;
  flex-shrink: 0;
}

.btn-copy:hover {
  opacity: 1;
  background: var(--bg-card);
}

/* 空状态 */
.ts-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px 20px;
  text-align: center;
  color: var(--text-secondary);
}

.ts-empty p {
  font-size: 15px;
}

.empty-hints {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
  margin-top: 8px;
  font-size: 13px;
}

.empty-hints code {
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 12px;
  background: var(--bg-card);
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid var(--border);
}

.ts-error p {
  color: var(--color-error);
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
  white-space: nowrap;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-now {
  background: var(--accent);
  color: var(--text-on-accent);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.btn-now:hover {
  filter: brightness(1.1);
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

.btn-precision {
  background: transparent;
  color: var(--text-muted);
  border: 1px solid var(--border);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 12px;
  padding: 3px 10px;
}

.btn-precision:hover {
  color: var(--text-primary);
  border-color: var(--text-muted);
}

.btn-precision.active {
  background: var(--accent);
  color: var(--text-on-accent);
  border-color: var(--accent);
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
.time-note { color: var(--text-muted); font-size: 12px; margin: 8px 0 16px; }

.ts-input, .result-value { min-width: 0; overflow-wrap: anywhere; }
@media (max-width: 620px) {
  .ts-main { padding: 12px; }
  .result-row { padding: 8px 0; gap: 7px; }
  .result-label { width: 60px; font-size: 12px; }
  .result-value { font-size: 13px; }
  .precision-bar,.precision-btns { flex-wrap: wrap; }
}
</style>
