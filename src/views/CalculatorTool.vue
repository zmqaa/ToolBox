<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useCopy } from '@/composables/useCopy'
import {
  evaluateExpression,
  formatCalculatorNumber,
  type CalculatorAngleMode,
} from '@/utils/calculator'

interface CalculationHistory {
  id: string
  expression: string
  result: string
}

type CalculatorKey = {
  label: string
  value?: string
  tip?: string
  action?:
    | 'clear'
    | 'backspace'
    | 'equals'
    | 'sign'
    | 'angle'
    | 'answer'
    | 'memory-clear'
    | 'memory-recall'
    | 'memory-add'
    | 'memory-subtract'
    | 'square'
    | 'reciprocal'
    | 'factorial'
  tone?: 'function' | 'operator' | 'equals'
}

const HISTORY_KEY = 'tool-calculator-history'
const MAX_HISTORY = 12

const expression = ref('')
const expressionInput = ref<HTMLInputElement | null>(null)
const hasEvaluated = ref(false)
const angleMode = ref<CalculatorAngleMode>('deg')
const memory = ref(0)
const lastAnswer = ref<number | null>(null)
const history = ref<CalculationHistory[]>(loadHistory())
const { copy, justCopied, copyError } = useCopy()

const keypadRows: CalculatorKey[][] = [
  [
    { label: 'MC', tip: '清除记忆中的数字', action: 'memory-clear', tone: 'function' },
    { label: 'MR', tip: '读取记忆中的数字', action: 'memory-recall', tone: 'function' },
    { label: 'M+', tip: '把当前结果加到记忆中', action: 'memory-add', tone: 'function' },
    { label: 'M−', tip: '从记忆中减去当前结果', action: 'memory-subtract', tone: 'function' },
    { label: 'ANS', tip: '插入上一次计算结果', action: 'answer', tone: 'function' },
    { label: 'DEG', tip: '切换三角函数角度模式：角度制 / 弧度制', action: 'angle', tone: 'function' },
  ],
  [
    { label: 'sin', tip: '正弦函数，例如 sin(30)', value: 'sin(', tone: 'function' },
    { label: 'cos', tip: '余弦函数，例如 cos(60)', value: 'cos(', tone: 'function' },
    { label: 'tan', tip: '正切函数，例如 tan(45)', value: 'tan(', tone: 'function' },
    { label: 'ln', tip: '自然对数，例如 ln(e)', value: 'ln(', tone: 'function' },
    { label: 'log', tip: '常用对数（以 10 为底）', value: 'log(', tone: 'function' },
    { label: 'abs', tip: '绝对值，例如 abs(-8)', value: 'abs(', tone: 'function' },
  ],
  [
    { label: '√', tip: '平方根，例如 √(9)', value: '√(', tone: 'function' },
    { label: 'x²', tip: '将当前表达式平方', action: 'square', tone: 'function' },
    { label: 'xʸ', tip: '幂运算，例如 2 xʸ 3', value: '^', tone: 'function' },
    { label: '1/x', tip: '计算当前表达式的倒数', action: 'reciprocal', tone: 'function' },
    { label: 'x!', tip: '阶乘，只支持非负整数', action: 'factorial', tone: 'function' },
    { label: 'e', tip: '自然常数 e', value: 'e', tone: 'function' },
  ],
  [
    { label: '(', tip: '插入左括号', value: '(', tone: 'function' },
    { label: ')', tip: '插入右括号', value: ')', tone: 'function' },
    { label: '7', value: '7' },
    { label: '8', value: '8' },
    { label: '9', value: '9' },
    { label: '÷', value: '÷', tone: 'operator' },
  ],
  [
    { label: '%', tip: '百分号，例如 15% 等于 0.15', value: '%', tone: 'function' },
    { label: 'π', tip: '圆周率 π', value: 'π', tone: 'function' },
    { label: '4', value: '4' },
    { label: '5', value: '5' },
    { label: '6', value: '6' },
    { label: '×', value: '×', tone: 'operator' },
  ],
  [
    { label: '±', tip: '切换当前表达式的正负号', action: 'sign', tone: 'function' },
    { label: '1', value: '1' },
    { label: '2', value: '2' },
    { label: '3', value: '3' },
    { label: '−', value: '−', tone: 'operator' },
    { label: '+', value: '+', tone: 'operator' },
  ],
  [
    { label: 'AC', tip: '清空当前输入', action: 'clear', tone: 'function' },
    { label: '⌫', tip: '删除最后一个字符', action: 'backspace', tone: 'function' },
    { label: '0', value: '0' },
    { label: '00', value: '00' },
    { label: '.', value: '.' },
    { label: '=', tip: '计算当前表达式', action: 'equals', tone: 'equals' },
  ],
]

const calculation = computed(() => {
  if (!expression.value.trim()) return { value: null, display: '0', error: '' }

  try {
    const value = evaluateExpression(expression.value, { angleMode: angleMode.value })
    return { value, display: formatCalculatorNumber(value), error: '' }
  } catch (error) {
    return {
      value: null,
      display: '—',
      error: error instanceof Error ? error.message : '无法计算这个表达式',
    }
  }
})

const result = computed(() => calculation.value.display)
const errorMessage = computed(() => hasEvaluated.value ? calculation.value.error : '')
const canCopy = computed(() => calculation.value.value !== null)
const hasMemory = computed(() => memory.value !== 0)

function loadHistory(): CalculationHistory[] {
  try {
    const saved = localStorage.getItem(HISTORY_KEY)
    if (!saved) return []

    const parsed: unknown = JSON.parse(saved)
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter((item): item is CalculationHistory => (
        typeof item === 'object'
        && item !== null
        && typeof (item as CalculationHistory).id === 'string'
        && typeof (item as CalculationHistory).expression === 'string'
        && typeof (item as CalculationHistory).result === 'string'
      ))
      .slice(0, MAX_HISTORY)
  } catch {
    return []
  }
}

function saveHistory() {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value))
  } catch {
    // 浏览器禁用本地存储时，计算功能仍然可用。
  }
}

function focusInput() {
  nextTick(() => expressionInput.value?.focus())
}

function prepareInput(value: string): string {
  if (!hasEvaluated.value) return expression.value
  if (calculation.value.value !== null && /^[+−\-×÷*/^%)]/.test(value)) return result.value
  return ''
}

function appendValue(value: string) {
  expression.value = prepareInput(value) + value
  hasEvaluated.value = false
  focusInput()
}

function clearExpression() {
  expression.value = ''
  hasEvaluated.value = false
  focusInput()
}

function removeLastCharacter() {
  if (hasEvaluated.value) {
    clearExpression()
    return
  }

  expression.value = expression.value.slice(0, -1)
  focusInput()
}

function toggleSign() {
  const current = hasEvaluated.value && calculation.value.value !== null
    ? result.value
    : expression.value

  if (!current) {
    expression.value = '-'
  } else if (!hasEvaluated.value && /[+−\-×÷*/^(]$/.test(current)) {
    expression.value = `${current}−`
  } else {
    expression.value = `−(${current})`
  }
  hasEvaluated.value = false
  focusInput()
}

function applyExpressionOperation(operation: 'square' | 'reciprocal' | 'factorial') {
  const current = hasEvaluated.value && calculation.value.value !== null
    ? result.value
    : expression.value.trim()

  if (!current || calculation.value.error) return

  if (operation === 'square') expression.value = `(${current})^2`
  if (operation === 'reciprocal') expression.value = `1/(${current})`
  if (operation === 'factorial') expression.value = `(${current})!`
  hasEvaluated.value = false
  focusInput()
}

function currentNumericValue(): number | null {
  return calculation.value.value
}

function clearMemory() {
  memory.value = 0
}

function recallMemory() {
  appendValue(formatCalculatorNumber(memory.value))
}

function changeMemory(amount: 1 | -1) {
  const current = currentNumericValue()
  if (current === null) return
  memory.value += current * amount
  if (Math.abs(memory.value) < 1e-12) memory.value = 0
}

function recallAnswer() {
  if (lastAnswer.value !== null) appendValue(formatCalculatorNumber(lastAnswer.value))
}

function toggleAngleMode() {
  angleMode.value = angleMode.value === 'deg' ? 'rad' : 'deg'
}

function calculate() {
  if (!expression.value.trim() || calculation.value.error) {
    hasEvaluated.value = true
    focusInput()
    return
  }

  const source = expression.value.replace(/\s+/g, ' ').trim()
  const entry: CalculationHistory = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    expression: source,
    result: result.value,
  }

  history.value = [
    entry,
    ...history.value.filter((item) => item.expression !== entry.expression || item.result !== entry.result),
  ].slice(0, MAX_HISTORY)
  saveHistory()
  lastAnswer.value = calculation.value.value
  hasEvaluated.value = true
  focusInput()
}

function pressKey(key: CalculatorKey) {
  if (key.action === 'clear') return clearExpression()
  if (key.action === 'backspace') return removeLastCharacter()
  if (key.action === 'equals') return calculate()
  if (key.action === 'sign') return toggleSign()
  if (key.action === 'angle') return toggleAngleMode()
  if (key.action === 'answer') return recallAnswer()
  if (key.action === 'memory-clear') return clearMemory()
  if (key.action === 'memory-recall') return recallMemory()
  if (key.action === 'memory-add') return changeMemory(1)
  if (key.action === 'memory-subtract') return changeMemory(-1)
  if (key.action === 'square') return applyExpressionOperation('square')
  if (key.action === 'reciprocal') return applyExpressionOperation('reciprocal')
  if (key.action === 'factorial') return applyExpressionOperation('factorial')
  if (key.value) appendValue(key.value)
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === '=') {
    event.preventDefault()
    calculate()
    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    clearExpression()
    return
  }

  if (hasEvaluated.value && /^[+\-*/^%)]$/.test(event.key)) {
    event.preventDefault()
    appendValue(event.key)
    return
  }

  if (event.key === '√') {
    event.preventDefault()
    appendValue('√(')
  }
}

function selectHistory(item: CalculationHistory) {
  expression.value = item.expression
  hasEvaluated.value = false
  focusInput()
}

function clearHistory() {
  history.value = []
  try {
    localStorage.removeItem(HISTORY_KEY)
  } catch {
    // 浏览器禁用本地存储时，忽略清理失败。
  }
}

async function copyResult() {
  if (canCopy.value) await copy(result.value)
}
</script>

<template>
  <div class="calculator-tool">
    <p v-if="copyError" class="copy-error" role="alert">{{ copyError }}</p>

    <div class="calculator-body">
      <main class="calculator-main">
        <section class="calculator-card" aria-label="计算器">
          <div class="display-card" :class="{ 'display-error': errorMessage }">
            <div class="display-heading">
              <label class="display-label" for="calculator-expression">表达式</label>
              <button
                class="clear-input-button"
                type="button"
                :disabled="!expression"
                title="清空当前输入，不会清除历史记录和记忆"
                @click="clearExpression"
              >清空输入</button>
            </div>
            <input
              id="calculator-expression"
              ref="expressionInput"
              v-model="expression"
              class="expression-input"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              spellcheck="false"
              placeholder="例如：(120 + 36) × 0.8"
              aria-label="计算表达式"
              @input="hasEvaluated = false"
              @keydown="handleKeydown"
            />
            <div class="display-meta">
              <span class="display-hints">
                支持 + − × ÷ % ^ ( ) √ π
                <span v-if="hasMemory" class="memory-indicator">M</span>
              </span>
              <div class="display-meta-actions">
                <span class="angle-label">{{ angleMode.toUpperCase() }}</span>
                <button class="copy-button" type="button" :disabled="!canCopy" @click="copyResult">
                  {{ justCopied ? '已复制' : '复制结果' }}
                </button>
              </div>
            </div>
            <div class="result-line" aria-live="polite">
              <span class="result-equals">=</span>
              <output class="result-value">{{ result }}</output>
            </div>
            <p v-if="errorMessage" class="error-message">{{ errorMessage }}</p>
          </div>

          <div class="keypad" aria-label="计算器按键">
            <div v-for="(row, rowIndex) in keypadRows" :key="rowIndex" class="keypad-row">
              <button
                v-for="key in row"
                :key="key.label"
                :class="['calculator-key', `key-${key.tone || 'number'}`]"
                :data-tooltip="key.tip || undefined"
                :aria-label="key.tip ? key.label + '：' + key.tip : key.label"
                type="button"
                @click="pressKey(key)"
              >{{ key.action === 'angle' ? angleMode.toUpperCase() : key.label }}</button>
            </div>
          </div>

          <p class="keyboard-tip">Enter 计算　 Esc 清空</p>
        </section>
      </main>

      <aside class="history-card">
        <div class="history-heading">
          <div>
            <h3>最近计算</h3>
            <p>点击记录可继续编辑</p>
          </div>
          <button v-if="history.length" class="history-clear" type="button" @click="clearHistory">清空</button>
        </div>

        <div v-if="history.length" class="history-list">
          <button
            v-for="item in history"
            :key="item.id"
            class="history-item"
            type="button"
            @click="selectHistory(item)"
          >
            <span class="history-expression">{{ item.expression }}</span>
            <span class="history-result">= {{ item.result }}</span>
          </button>
        </div>
        <div v-else class="history-empty">
          <span class="history-empty-mark">=</span>
          <p>完成一次计算后，记录会显示在这里。</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.calculator-tool {
  min-height: 100%;
  background: var(--bg-page);
}

.calculator-body {
  display: grid;
  grid-template-columns: minmax(0, 720px) minmax(240px, 300px);
  justify-content: center;
  align-items: start;
  gap: 16px;
  padding: 16px;
}

.history-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 5px;
  box-shadow: var(--shadow-sm);
}

.calculator-card {
  padding: 0;
}

.display-card {
  padding: 10px 14px;
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: 5px;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.display-card:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-light);
}

.display-card.display-error {
  border-color: var(--color-error);
}

.display-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.display-label {
  display: block;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.8px;
}

.clear-input-button {
  padding: 4px 8px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: transparent;
  color: var(--text-muted);
  font-size: 12px;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
}

.clear-input-button:hover:not(:disabled) {
  border-color: var(--accent);
  background: var(--accent-light);
  color: var(--text-primary);
}

.clear-input-button:disabled {
  opacity: 0.45;
  cursor: default;
}

.expression-input {
  display: block;
  width: 100%;
  min-height: 42px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--text-primary);
  font-size: 22px;
  line-height: 1.4;
  text-align: right;
}

.expression-input::placeholder {
  color: var(--text-muted);
  opacity: 0.7;
}

.display-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 8px;
  color: var(--text-muted);
  font-size: 12px;
}

.display-hints {
  display: flex;
  align-items: center;
  gap: 8px;
}

.memory-indicator,
.angle-label {
  padding: 1px 5px;
  border: 1px solid var(--accent);
  border-radius: 4px;
  color: var(--accent);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 11px;
  font-weight: 600;
}

.display-meta-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.copy-button,
.history-clear {
  padding: 3px 7px;
  background: transparent;
  color: var(--text-muted);
  border-radius: 5px;
  font-size: 12px;
}

.copy-button:hover:not(:disabled),
.history-clear:hover {
  background: var(--tag-bg);
  color: var(--text-primary);
}

.copy-button:disabled {
  opacity: 0.45;
  cursor: default;
}

.result-line {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: 10px;
  min-height: 58px;
  margin-top: 8px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}

.result-equals {
  color: var(--text-muted);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 18px;
}

.result-value {
  overflow-x: auto;
  color: var(--accent);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 32px;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
}

.error-message {
  margin-top: 8px;
  color: var(--color-error);
  font-size: 12px;
  text-align: right;
}

.keypad {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}

.keypad-row {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;
}

.calculator-key {
  min-height: clamp(40px, 5.4dvh, 58px);
  padding: 8px 4px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--bg-card);
  color: var(--text-primary);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 17px;
  font-weight: 600;
  transition: border-color 0.15s, background 0.15s, color 0.15s, transform 0.1s;
}

.calculator-key:hover {
  border-color: var(--accent);
  background: var(--accent-light);
}

.calculator-key:active {
  transform: translateY(1px);
}

.calculator-key[data-tooltip] {
  position: relative;
}

.calculator-key[data-tooltip]::after {
  position: absolute;
  z-index: 20;
  bottom: calc(100% + 8px);
  left: 50%;
  max-width: 220px;
  padding: 5px 8px;
  border: 1px solid var(--border-light);
  border-radius: 5px;
  background: var(--bg-elevated);
  box-shadow: var(--shadow-md);
  color: var(--text-primary);
  content: attr(data-tooltip);
  font-family: inherit;
  font-size: 11px;
  font-weight: 400;
  line-height: 1.4;
  opacity: 0;
  pointer-events: none;
  text-align: center;
  transform: translate(-50%, 4px);
  transition: opacity 0.15s, transform 0.15s;
  white-space: nowrap;
}

.calculator-key[data-tooltip]:hover::after,
.calculator-key[data-tooltip]:focus-visible::after {
  opacity: 1;
  transform: translate(-50%, 0);
}

.key-function {
  color: var(--text-secondary);
  font-size: 14px;
}

.key-operator {
  color: var(--accent);
  background: var(--accent-light);
}

.key-equals {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--text-on-accent);
}

.key-equals:hover {
  background: var(--accent-hover);
  color: var(--text-on-accent);
}

.keyboard-tip {
  margin: 14px 2px 0;
  color: var(--text-muted);
  font-size: 12px;
  text-align: center;
}

@media (max-width: 1160px) {
  .calculator-body {
    grid-template-columns: minmax(0, 720px);
  }

  .history-card {
    width: 100%;
  }
}

.history-card {
  min-height: 260px;
  padding: 18px;
}

.history-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--border);
}

.history-heading h3 {
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 600;
}

.history-heading p {
  margin-top: 3px;
  color: var(--text-muted);
  font-size: 12px;
}

.history-list {
  display: flex;
  flex-direction: column;
}

.history-item {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
  width: 100%;
  padding: 13px 2px;
  border-bottom: 1px solid var(--border);
  background: transparent;
  color: var(--text-primary);
  text-align: right;
  transition: color 0.15s, background 0.15s;
}

.history-item:last-child {
  border-bottom: none;
}

.history-item:hover {
  padding-right: 7px;
  padding-left: 7px;
  background: var(--tag-bg);
  color: var(--accent);
}

.history-expression,
.history-result {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.history-expression {
  color: var(--text-secondary);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 13px;
}

.history-result {
  color: var(--accent);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 15px;
  font-weight: 600;
}

.history-empty {
  display: flex;
  min-height: 190px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
  color: var(--text-muted);
  text-align: center;
}

.history-empty-mark {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 1px dashed var(--border-light);
  border-radius: 50%;
  color: var(--accent);
  font-family: 'Cascadia Code', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
}

.history-empty p {
  max-width: 180px;
  font-size: 12px;
  line-height: 1.6;
}

@media (max-width: 767px) {

  .calculator-body {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px 14px 28px;
  }

  .calculator-main,
  .history-card {
    width: 100%;
  }

  .calculator-card {
    padding: 14px;
  }

  .history-card {
    min-height: 0;
  }

  .history-empty {
    min-height: 130px;
  }
}

@media (max-width: 420px) {
  .display-card {
    padding: 14px 12px 12px;
  }

  .expression-input {
    font-size: 19px;
  }

  .display-meta {
    align-items: flex-end;
    flex-direction: column;
    gap: 4px;
  }

  .result-value {
    font-size: 28px;
  }

  .calculator-key {
    min-height: 44px;
    font-size: 16px;
  }
}

.calculator-main, .calculator-key { min-width: 0; }
@media (max-width: 500px) {
  .keypad-row { grid-template-columns: repeat(6,minmax(0,1fr)); gap: 4px; }
  .calculator-key { padding-inline: 1px; font-size: 13px; }
}
</style>
