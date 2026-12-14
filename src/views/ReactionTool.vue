<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { createReactionGame, reactionSummary, REACTION_ROUNDS, type ReactionState } from '@/utils/reaction'
import { randomUnit } from '@/utils/random'

interface ReactionRecord { id: string; at: number; scores: (number | null)[]; earlyCount?: number }
const storageKey = 'tool-reaction-records-v1'
const state = ref<ReactionState>({ phase: 'idle', scores: [], last: null, earlyCount: 0 })
const records = ref<ReactionRecord[]>([])
const storageMessage = ref('')
const summary = computed(() => reactionSummary(state.value.scores))
const bestEver = computed(() => {
  const scores = records.value.flatMap(record => record.scores)
  return reactionSummary(scores)?.best ?? null
})
const game = createReactionGame({
  now: () => performance.now(), delay: (callback, ms) => window.setTimeout(callback, ms), cancelDelay: id => window.clearTimeout(id),
  frame: callback => window.requestAnimationFrame(callback), cancelFrame: id => window.cancelAnimationFrame(id), random: randomUnit,
  onChange(next) {
    const previous = state.value.phase
    state.value = next
    if (next.phase === 'complete' && previous !== 'complete') {
      records.value = [{ id: crypto.randomUUID(), at: Date.now(), scores: [...next.scores], earlyCount: next.earlyCount }, ...records.value].slice(0, 10)
      persist()
    }
  },
})
const phaseCopy = computed(() => ({
  idle: { title: '准备好了吗？', detail: '点击开始，等待区域变绿后，尽快再点一次' },
  waiting: { title: '等待变绿…', detail: '稳住，现在不要点' },
  ready: { title: '现在，点击！', detail: '也可以按空格或回车' },
  early: { title: '点早了', detail: '点击重试本轮' },
  paused: { title: '这一轮已暂停', detail: '离开测试区域或等待过久时会暂停，点击重新开始这一轮' },
  result: { title: `${state.value.last} ms`, detail: `第 ${state.value.scores.length} 轮完成，点击进入下一轮` },
  complete: { title: '测试完成', detail: `有效 ${summary.value?.rounds ?? 0} 轮，抢跑 ${state.value.earlyCount} 次。点击再测一组` },
})[state.value.phase])
function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify(records.value)); storageMessage.value = '' }
  catch { storageMessage.value = '成绩已显示，但当前浏览器无法保存历史记录' }
}
function onPointer(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return
  event.preventDefault()
  ;(event.currentTarget as HTMLButtonElement).focus({ preventScroll: true })
  game.press()
}
function onKey(event: KeyboardEvent) {
  if (![' ', 'Enter'].includes(event.key)) return
  event.preventDefault()
  if (!event.repeat) game.press()
}
function onAccessibleClick(event: MouseEvent) { if (event.detail === 0) game.press() }
function onHidden() { if (document.hidden) game.pause() }
function clearHistory() { records.value = []; persist() }
onMounted(() => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(saved)) records.value = saved.filter((item): item is ReactionRecord => item && typeof item.id === 'string' && Number.isFinite(item.at) && item.at > 0 && Array.isArray(item.scores) && item.scores.length === REACTION_ROUNDS && item.scores.every((value: unknown) => value === null || (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10000)) && (item.earlyCount === undefined || (Number.isSafeInteger(item.earlyCount) && item.earlyCount >= item.scores.filter((score: unknown) => score === null).length))).slice(0, 10)
  } catch { /* 存储不可用时仍可完成测试。 */ }
  document.addEventListener('visibilitychange', onHidden)
  window.addEventListener('blur', game.pause)
})
onUnmounted(() => { game.dispose(); document.removeEventListener('visibilitychange', onHidden); window.removeEventListener('blur', game.pause) })
</script>

<template>
  <div class="tool-workbench">
    <div class="tool-workbench-body reaction-body">
      <div class="reaction-heading"><router-link to="/fun">返回趣味性</router-link><span>每组 {{ REACTION_ROUNDS }} 轮 · 支持鼠标、触屏和键盘</span></div>
      <button class="reaction-stage" :class="`phase-${state.phase}`" @pointerdown="onPointer" @keydown="onKey" @click="onAccessibleClick" @blur="game.pause">
        <strong>{{ phaseCopy.title }}</strong><span>{{ phaseCopy.detail }}</span>
      </button>
      <div class="round-progress" aria-label="测试进度"><span v-for="round in REACTION_ROUNDS" :key="round" :class="{ finished: round <= state.scores.length, current: round === state.scores.length + 1 && state.phase !== 'idle' }">{{ round <= state.scores.length ? `${state.scores[round - 1]} ms` : `第 ${round} 轮` }}</span></div>
      <p class="sr-only" aria-live="polite">{{ state.phase === 'result' ? `第${state.scores.length}轮：${state.last}毫秒` : state.phase === 'complete' ? phaseCopy.detail : state.phase === 'early' ? '抢跑，请重试本轮' : '' }}</p>
      <div class="reaction-stats"><div><span>本组平均</span><strong>{{ summary ? summary.average : '—' }}<small v-if="summary">ms</small></strong></div><div><span>本组最快</span><strong>{{ summary ? summary.best : '—' }}<small v-if="summary">ms</small></strong></div><div><span>本组抢跑</span><strong>{{ state.earlyCount }}<small>次</small></strong></div><div><span>历史最快单轮</span><strong>{{ bestEver ?? '—' }}<small v-if="bestEver !== null">ms</small></strong></div></div>
      <div class="reaction-notes"><p>点击区域开始；红色时等待，绿色时尽快点击。单位为毫秒（ms），数值越小，本次反应越快。抢跑会计数，重试本轮。完成五轮有效成绩后结束。</p><p>离开测试区域、页面或窗口会暂停当前轮。结果受屏幕、输入设备和浏览器影响，仅作趣味体验。</p><button class="tool-button" @click="game.reset">重新开始</button></div>
      <section class="tool-panel reaction-history"><div class="tool-subheading"><h3>最近测试</h3><button v-if="records.length" class="history-clear" @click="clearHistory">清空历史</button></div><p v-if="!records.length" class="tool-note">完成五轮后，会在当前浏览器保存成绩，最多保留 10 组。</p><ol v-else class="history-list">
        <li v-for="record in records" :key="record.id">
          <details>
            <summary>
              <span class="history-summary">
                <time>{{ new Date(record.at).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) }}</time>
                <span>平均 <strong>{{ reactionSummary(record.scores)?.average ?? '—' }}</strong> ms</span>
                <span>最快 <strong>{{ reactionSummary(record.scores)?.best ?? '—' }}</strong> ms</span>
                <span>抢跑 <strong>{{ record.earlyCount === undefined ? '未记录' : `${record.earlyCount} 次` }}</strong></span>
              </span>
            </summary>
            <ol class="history-rounds" aria-label="每轮成绩">
              <li v-for="(score, index) in record.scores" :key="index">
                <span>第 {{ index + 1 }} 轮</span>
                <strong>{{ score === null ? '抢跑' : `${score} ms` }}</strong>
              </li>
            </ol>
          </details>
        </li>
      </ol><p v-if="storageMessage" class="tool-message" role="status">{{ storageMessage }}</p></section>
    </div>
  </div>
</template>

<style scoped>
.reaction-body { display: block; padding: 14px 18px; }.reaction-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 20px; font-size: 11px; color: var(--text-muted); }.reaction-heading a { display: inline-flex; align-items: center; gap: 7px; }.reaction-heading a svg { transform: rotate(180deg); }
.reaction-stage { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 17px; width: 100%; min-height: max(260px, 45dvh); padding: 38px 24px; border: 1px solid var(--accent-border); border-radius: 5px; color: var(--accent); background: var(--accent-light); user-select: none; touch-action: manipulation; }.reaction-stage strong { font-size: clamp(28px, 5vw, 48px); font-weight: 650; line-height: 1.3; }.reaction-stage > span { font-size: 13px; line-height: 1.8; }.reaction-stage.phase-waiting { background: #92364a; color: #fff; border-color: transparent; }.reaction-stage.phase-ready { background: #19794e; color: #fff; border-color: transparent; }.reaction-stage.phase-early { color: var(--color-warning); border-color: var(--color-warning); background: var(--bg-card); }
.round-progress { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 9px; margin-top: 14px; }.round-progress span { padding: 10px 4px; border: 1px solid var(--border); border-radius: 5px; color: var(--text-muted); font-size: 11px; text-align: center; }.round-progress span.finished { color: var(--accent); background: var(--accent-light); border-color: var(--accent-border); }.round-progress span.current { border-color: var(--text-muted); }
.reaction-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin: 14px 0; border-block: 1px solid var(--border); }.reaction-stats > div { padding: 10px; }.reaction-stats span { display: block; font-size: 11px; color: var(--text-muted); }.reaction-stats strong { display: block; margin-top: 3px; color: var(--text-primary); font-size: 20px; font-weight: 600; }.reaction-stats small { margin-left: 5px; color: var(--text-muted); font-size: 11px; font-weight: normal; }
.reaction-notes { margin-bottom: 26px; color: var(--text-muted); font-size: 11px; line-height: 1.9; }.reaction-notes button { margin-top: 15px; }.reaction-history ol { list-style: none; }.history-list > li { border-top: 1px solid var(--border-light); }.history-list summary { padding: 13px 0; cursor: pointer; color: var(--text-muted); font-size: 12px; }.history-summary { display: inline-flex; flex-wrap: wrap; gap: 6px 14px; }.history-rounds { display: grid; grid-template-columns: repeat(auto-fit, minmax(78px, 1fr)); gap: 8px; padding-bottom: 13px; }.history-rounds li { display: grid; gap: 4px; padding: 8px; border-radius: 6px; background: var(--tag-bg); color: var(--text-muted); font-size: 12px; }.reaction-history strong { color: var(--text-secondary); font-weight: 550; }.history-clear { color: var(--text-muted); font-size: 11px; background: transparent; padding: 5px; }.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
@media (max-width: 479px) { .reaction-heading > span { display: none; }.reaction-stage { min-height: 260px; padding: 28px 18px; }.reaction-stage > span { font-size: 11px; }.round-progress { gap: 5px; }.round-progress span { font-size: 10px; }.reaction-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }.reaction-stats > div { padding: 15px 11px; }.reaction-stats span { font-size: 10px; }.reaction-stats strong { font-size: 21px; }.reaction-history li { gap: 7px; flex-wrap: wrap; } }
</style>
