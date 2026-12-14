<script setup lang="ts">
import { useCopy } from '@/composables/useCopy'
import { usePasswordStore } from '@/stores/passwordStore'

const store = usePasswordStore()

store.generate()

const LENGTH_PRESETS = [8, 12, 16, 20, 24, 32]

const { copy, copiedKey, copyError } = useCopy()
function doCopy(text: string | number, key: string) {
  void copy(String(text), key)
}
function doCopyAll() {
  void copy(store.passwords.join('\n'), 'all')
}
</script>

<template>
  <div class="password-tool">

    <p v-if="copyError" class="copy-error" role="alert">{{ copyError }}</p>
    <div class="viewer-body">
      <div class="pw-main">
        <!-- 设置区 -->
        <div class="settings-card">
          <div class="setting-row">
            <span class="setting-label">长度</span>
            <div class="len-group">
              <button
                v-for="n in LENGTH_PRESETS"
                :key="n"
                :class="['btn btn-option', { active: store.opts.length === n }]"
                @click="store.opts.length = n; store.generate()"
              >{{ n }}</button>
              <input
                type="number"
                class="len-input" aria-label="自定义密码长度"
                :value="store.opts.length"
                @input="store.opts.length = Math.max(4, Math.min(128, Math.floor(Number(($event.target as HTMLInputElement).value)))); store.generate()"
                min="4" max="128"
              />
            </div>
          </div>
          <div class="setting-row">
            <span class="setting-label">字符集</span>
            <div class="checkbox-group">
              <label :class="['cb', { active: store.opts.upper }]">
                <input type="checkbox" v-model="store.opts.upper" @change="store.generate" /> A-Z
              </label>
              <label :class="['cb', { active: store.opts.lower }]">
                <input type="checkbox" v-model="store.opts.lower" @change="store.generate" /> a-z
              </label>
              <label :class="['cb', { active: store.opts.digits }]">
                <input type="checkbox" v-model="store.opts.digits" @change="store.generate" /> 0-9
              </label>
              <label :class="['cb', { active: store.opts.symbols }]">
                <input type="checkbox" v-model="store.opts.symbols" @change="store.generate" /> !@#$
              </label>
            </div>
          </div>
          <div class="setting-row">
            <span class="setting-label">过滤</span>
            <div class="checkbox-group">
              <label :class="['cb', { active: store.opts.excludeAmbiguous }]">
                <input type="checkbox" v-model="store.opts.excludeAmbiguous" @change="store.generate" />
                排除易混淆 (0/O/1/l/I)
              </label>
            </div>
          </div>
          <div class="setting-row">
            <span class="setting-label">数量</span>
            <div class="len-group">
              <button
                v-for="n in [1, 5, 10, 20]"
                :key="n"
                :class="['btn btn-option', { active: store.opts.count === n }]"
                @click="store.opts.count = n; store.generate()"
              >{{ n }}</button>
            </div>
          </div>
        </div>

        <p v-if="store.error" class="copy-error" role="alert">{{ store.error }}</p>
        <!-- 结果区 -->
        <div class="pw-results" v-if="store.passwords.length">
          <div
            v-for="(pw, i) in store.passwords"
            :key="i"
            class="pw-row"
          >
            <div class="pw-strength-bar">
              <div
                class="pw-strength-fill"
                :style="{
                  width: store.getStrength(pw).score + '%',
                  background: store.STRENGTH_COLORS[store.getStrength(pw).level],
                }"
              ></div>
            </div>
            <code class="pw-text">{{ pw }}</code>
            <span
              class="pw-badge"
              :style="{ background: store.STRENGTH_COLORS[store.getStrength(pw).level] }"
            >{{ store.STRENGTH_LABELS[store.getStrength(pw).level] }} · {{ store.getStrength(pw).score }}分</span>
            <button class="btn btn-copy" @click="doCopy(pw, `password-${i}`)" :title="copiedKey === `password-${i}` ? '已复制' : '复制'">{{ copiedKey === `password-${i}` ? '已复制' : '复制' }}</button>
          </div>
          <div class="pw-actions">
            <button v-if="store.passwords.length > 1" class="btn btn-secondary" @click="doCopyAll">{{ copiedKey === 'all' ? '已复制' : '复制全部' }}</button>
            <button class="btn btn-now" @click="store.generate">重新生成</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 状态栏 -->
    <div class="status-bar" :class="{ 'status-error': store.error }">
      <span class="status-dot" :class="store.error ? 'err' : 'ok'"></span>
      <span class="status-chunk">{{ store.passwords.length }} 个密码</span>
      <span class="status-sep">·</span>
      <span class="status-chunk">字符池 {{ store.poolSize }}</span>
      <span class="status-sep">·</span>
      <span class="status-chunk">排除混淆 {{ store.opts.excludeAmbiguous ? '开' : '关' }}</span>
    </div>
  </div>
</template>

<style scoped>
.password-tool {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-page);
}

.viewer-body {
  flex: 1;
  overflow: hidden;
}

.pw-main {
  width: 100%;
  min-width: 0;
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow: auto;
  height: 100%;
}

/* 设置卡片 */
.settings-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 4px 0;
}

.setting-row {
  display: flex;
  align-items: center;
  padding: 10px 14px;
  gap: 16px;
  border-bottom: 1px solid var(--border);
}

.setting-row:last-child {
  border-bottom: none;
}

.setting-label {
  width: 56px;
  flex-shrink: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.len-group {
  display: flex;
  gap: 4px;
  align-items: center;
}

.len-input {
  width: 58px;
  padding: 5px 8px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 14px;
  text-align: center;
  outline: none;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.len-input:focus {
  border-color: var(--accent);
}

.checkbox-group {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.cb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: var(--text-secondary);
  cursor: pointer;
  user-select: none;
  padding: 4px 10px;
  border-radius: 4px;
  border: 1px solid var(--border);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.cb.active {
  background: var(--accent-light);
  border-color: var(--accent);
  color: var(--text-primary);
}

.cb input { position: absolute; opacity: 0; }
.cb:focus-within { outline: 2px solid var(--accent); }

/* 结果 */
.pw-results {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.pw-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
}

.pw-strength-bar {
  width: 4px;
  height: 32px;
  border-radius: 2px;
  background: var(--border);
  overflow: hidden;
  flex-shrink: 0;
}

.pw-strength-fill {
  width: 100%;
  height: 100%;
  transition: height 0.15s, background 0.15s;
}

.pw-text {
  flex: 1;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 16px;
  color: var(--text-primary);
  word-break: break-all;
  letter-spacing: 0.5px;
}

.pw-badge {
  font-size: 12px;
  font-weight: 600;
  color: #fff;
  padding: 2px 8px;
  border-radius: 3px;
  white-space: nowrap;
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.pw-actions {
  display: flex;
  gap: 10px;
  margin-top: 6px;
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

.btn-copy {
  background: none;
  font-size: 14px;
  opacity: 0.4;
  padding: 4px 6px;
}

.btn-copy:hover {
  opacity: 1;
  background: var(--bg-card);
}

.btn-now {
  background: var(--accent);
  color: var(--text-on-accent);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.btn-now:hover {
  filter: brightness(1.1);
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

/* 状态栏 */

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
.status-error { color: var(--color-error); }
.status-dot.err { background: var(--color-error); }

.len-group,.pw-actions { flex-wrap: wrap; }
.checkbox-group { gap: 5px; }
.pw-actions { order: -1; margin: 0; padding: 8px 12px; justify-content: flex-end; border-bottom: 1px solid var(--border); }
@media (min-width: 1050px) {
  .pw-main { display: grid; grid-template-columns: 350px minmax(0,1fr); padding: 0; gap: 0; }
  .settings-card { background: var(--bg-card); overflow: auto; }
  .setting-row { flex-direction: column; align-items: stretch; gap: 8px; padding: 16px; }
  .pw-results { overflow: auto; min-width: 0; border-left: 1px solid var(--border); }
  .pw-actions { position: sticky; top: 0; background: var(--bg-page); }
}
@media (max-width: 650px) {
  .pw-main { padding: 10px; gap: 6px; }
  .setting-row { align-items: stretch; flex-direction: column; gap: 6px; padding: 8px 0; }
  .pw-row { padding: 10px 0; gap: 6px; }
  .pw-text { min-width: 0; font-size: 14px; }
}
</style>
