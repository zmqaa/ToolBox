<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { landingRotation, parseChoices, splitGroups, weightedChoice, wheelSegments, type WheelChoice } from '@/utils/wheel'
import { randomInteger } from '@/utils/random'
import { useCopy } from '@/composables/useCopy'

interface SavedSet { id: string; name: string; text: string; weights: Record<string, number> }
const storageKey = 'tool-wheel-sets-v1'
const mode = ref<'spin' | 'groups'>('spin')
const text = ref('牛肉面\n饺子\n盖饭\n麻辣烫')
const weights = ref<Record<string, number>>({})
const noRepeat = ref(false)
const picked = ref<string[]>([])
const result = ref('')
const history = ref<string[]>([])
const groups = ref<string[][]>([])
const groupCount = ref(2)
const spinning = ref(false)
const animating = ref(false)
const duration = ref(3600)
const rotation = ref(0)
const canvas = ref<HTMLCanvasElement>()
const disc = ref<HTMLElement>()
const displayed = ref<WheelChoice[]>([])
const savedSets = ref<SavedSet[]>([])
const selectedSet = ref('')
const setName = ref('')
const message = ref('')
const actionError = ref('')
const { copy, justCopied, copyError } = useCopy()
let spinTimer: ReturnType<typeof setTimeout> | undefined
let disposed = false
const parsed = computed(() => {
  try { return { choices: parseChoices(text.value, weights.value), error: '' } }
  catch (reason) { return { choices: [] as WheelChoice[], error: reason instanceof Error ? reason.message : '选项格式不正确' } }
})
const choices = computed(() => parsed.value.choices)
const eligible = computed(() => noRepeat.value ? choices.value.filter(choice => !picked.value.includes(choice.label)) : choices.value)
const totalWeight = computed(() => eligible.value.reduce((sum, choice) => sum + choice.weight, 0))
const groupText = computed(() => groups.value.map((group, index) => `第 ${index + 1} 组：${group.join('、')}`).join('\n'))

function drawWheel() {
  const context = canvas.value?.getContext('2d')
  if (!context) return
  const colors = ['#9bbff0', '#9ed9cb', '#bcb0e4', '#edc7af', '#c9dca7', '#a9cddd', '#e7b8cc', '#d3c49a']
  context.clearRect(0, 0, 720, 720)
  const segments = wheelSegments(displayed.value)
  if (!segments.length) { context.fillStyle = '#8c9cb233'; context.beginPath(); context.arc(360, 360, 332, 0, Math.PI * 2); context.fill(); return }
  segments.forEach((segment, index) => {
    const start = (segment.start - 90) * Math.PI / 180
    const end = (segment.end - 90) * Math.PI / 180
    context.beginPath(); context.moveTo(360, 360); context.arc(360, 360, 332, start, end); context.closePath()
    context.fillStyle = colors[index % colors.length]; context.fill()
    context.strokeStyle = '#ffffff70'; context.lineWidth = 2; context.stroke()
    if (segment.end - segment.start < 7) return
    const angle = (segment.center - 90) * Math.PI / 180
    context.save(); context.translate(360 + Math.cos(angle) * 220, 360 + Math.sin(angle) * 220)
    context.rotate(angle + (Math.cos(angle) < 0 ? Math.PI : 0))
    context.fillStyle = '#21334c'; context.textAlign = 'center'; context.textBaseline = 'middle'
    context.font = `600 ${displayed.value.length > 16 ? 18 : 23}px sans-serif`
    const label = Array.from(segment.label)
    context.fillText(label.length > 8 ? `${label.slice(0, 7).join('')}…` : segment.label, 0, 0, 200)
    context.restore()
  })
}
watch([choices, noRepeat], () => {
  if (spinning.value) return
  picked.value = []; result.value = ''; groups.value = []; displayed.value = [...choices.value]; rotation.value = 0
}, { immediate: true })
watch(mode, () => void nextTick(drawWheel))
watch(displayed, () => void nextTick(drawWheel), { deep: true })

async function spin() {
  if (spinning.value || !eligible.value.length) return
  actionError.value = ''
  try {
    const pool = [...eligible.value]
    const index = weightedChoice(pool)
    const segment = wheelSegments(pool)[index]
    const winner = pool[index].label
    spinning.value = true; animating.value = false; result.value = ''; displayed.value = pool; rotation.value = 0
    await nextTick()
    if (disposed) return
    void disc.value?.offsetWidth
    duration.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 80 : 3600
    animating.value = true
    rotation.value = landingRotation(0, segment.center, 5 + randomInteger(3))
    spinTimer = setTimeout(() => {
      result.value = winner
      history.value = [winner, ...history.value].slice(0, 8)
      if (noRepeat.value) picked.value = [...picked.value, winner]
      spinning.value = false; animating.value = false
    }, duration.value + 40)
  } catch (reason) { spinning.value = false; actionError.value = reason instanceof Error ? reason.message : '抽取失败，请重试' }
}
function resetDraw() { if (spinning.value) return; picked.value = []; result.value = ''; displayed.value = [...choices.value]; rotation.value = 0 }
function makeGroups() {
  actionError.value = ''
  try { groups.value = splitGroups(choices.value.map(choice => choice.label), Number(groupCount.value)) }
  catch (reason) { actionError.value = reason instanceof Error ? reason.message : '分组失败，请检查人数与组数' }
}
function setWeight(label: string, event: Event) {
  const input = event.target as HTMLInputElement
  const value = Math.max(1, Math.min(100, Math.floor(Number(input.value) || 1)))
  weights.value = { ...weights.value, [label]: value }; input.value = String(value)
}
function sample(kind: 'food' | 'weekend' | 'team') {
  text.value = kind === 'food' ? '牛肉面\n饺子\n盖饭\n麻辣烫' : kind === 'weekend' ? '散步\n看电影\n逛书店\n骑行\n在家休息' : '小林\n小陈\n小周\n小李\n小王\n小赵'
  weights.value = {}; selectedSet.value = ''; setName.value = ''; message.value = ''
}
function loadSet(id: string) {
  const saved = savedSets.value.find(item => item.id === id)
  if (!saved) return
  text.value = saved.text; weights.value = { ...saved.weights }; setName.value = saved.name; selectedSet.value = id
}
function persistSets() {
  try { localStorage.setItem(storageKey, JSON.stringify(savedSets.value)); return true }
  catch { message.value = '当前浏览器无法保存选项，请检查本地存储设置'; return false }
}
function saveSet() {
  if (!choices.value.length || parsed.value.error) return
  const name = setName.value.trim()
  if (!name) { message.value = '先给这组选项起个名字，例如“午饭菜单”'; return }
  const existing = savedSets.value.find(item => item.name === name)
  const saved = { id: existing?.id ?? crypto.randomUUID(), name: name.slice(0, 30), text: choices.value.map(item => item.label).join('\n'), weights: Object.fromEntries(choices.value.map(item => [item.label, item.weight])) }
  savedSets.value = [saved, ...savedSets.value.filter(item => item.id !== saved.id)].slice(0, 10)
  selectedSet.value = saved.id
  if (persistSets()) message.value = '已保存在当前浏览器，下次打开可以继续使用'
}
function deleteSet() {
  savedSets.value = savedSets.value.filter(item => item.id !== selectedSet.value)
  selectedSet.value = ''; message.value = ''
  persistSets()
}
onMounted(() => {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(raw)) savedSets.value = raw.slice(0, 10).filter((item): item is SavedSet => {
      try { return item && typeof item.id === 'string' && typeof item.name === 'string' && item.name.length <= 30 && typeof item.text === 'string' && item.text.length <= 1400 && item.weights && typeof item.weights === 'object' && parseChoices(item.text, item.weights).length > 0 }
      catch { return false }
    })
    if (savedSets.value[0]) loadSet(savedSets.value[0].id)
  } catch { /* 无有效保存时使用示例选项。 */ }
  drawWheel()
})
onUnmounted(() => { disposed = true; clearTimeout(spinTimer) })
</script>

<template>
  <div class="tool-workbench">
    <div class="tool-workbench-body">
      <div class="tool-tabs" role="group" aria-label="选择模式"><button :aria-pressed="mode === 'spin'" :disabled="spinning" @click="mode = 'spin'">转盘选择</button><button :aria-pressed="mode === 'groups'" :disabled="spinning" @click="mode = 'groups'">随机分组</button></div>
      <div class="tool-workbench-grid">
        <div>
          <section class="tool-panel">
            <div class="tool-subheading"><h3>{{ mode === 'spin' ? '候选选项' : '参与人员' }}</h3><span>{{ choices.length }} 项</span></div>
            <div class="sample-buttons"><button :disabled="spinning" @click="sample('food')">午饭菜单</button><button :disabled="spinning" @click="sample('weekend')">周末活动</button><button :disabled="spinning" @click="sample('team')">团队分组</button></div>
            <label class="tool-field"><span>每行一项，重复内容自动合并</span><textarea v-model="text" :disabled="spinning" maxlength="1400" rows="6" placeholder="牛肉面&#10;饺子&#10;盖饭"></textarea></label>
            <p v-if="parsed.error" class="tool-message error" role="alert">{{ parsed.error }}</p>
            <template v-if="mode === 'spin'">
              <label class="tool-checkbox"><input v-model="noRepeat" :disabled="spinning" type="checkbox" />不重复抽取</label>
              <div v-if="choices.length" class="weight-list">
                <div class="weight-heading"><span>选项</span><span>下次概率 / 权重</span></div>
                <label v-for="choice in choices" :key="choice.label" class="weight-row"><span :title="choice.label">{{ choice.label }}</span><small>{{ noRepeat && picked.includes(choice.label) ? '已选' : `${(choice.weight / totalWeight * 100).toFixed(1)}%` }}</small><input type="number" :value="choice.weight" min="1" max="100" :disabled="spinning" :aria-label="`${choice.label}的权重`" @change="setWeight(choice.label, $event)" /></label>
              </div>
              <p class="tool-note">权重越大，扇区越大，被抽中的机会也越高。{{ noRepeat ? `本轮还剩 ${eligible.length} 项。` : '权重相同时，每项机会相同。' }}</p>
            </template>
            <template v-else><label class="tool-field"><span>分成几组</span><input v-model.number="groupCount" type="number" min="2" :max="choices.length" /></label><p class="tool-note">每个人只出现一次，各组人数最多相差 1 人；分组不使用权重。</p></template>
          </section>
          <section class="tool-panel">
            <h3>保存常用选项</h3>
            <label v-if="savedSets.length" class="tool-field"><span>已保存</span><select :value="selectedSet" :disabled="spinning" @change="loadSet(($event.target as HTMLSelectElement).value)"><option value="">选择一组选项</option><option v-for="item in savedSets" :key="item.id" :value="item.id">{{ item.name }}</option></select></label>
            <label class="tool-field"><span>选项名称</span><input v-model="setName" maxlength="30" placeholder="例如：午饭菜单" :disabled="spinning" /></label>
            <div class="save-actions"><button class="tool-button" :disabled="spinning || !choices.length" @click="saveSet">保存这组</button><button class="tool-button" :disabled="spinning || !selectedSet" @click="deleteSet">删除保存</button></div>
            <p v-if="message" class="tool-message" role="status">{{ message }}</p>
            <p class="tool-note">最多保存 10 组，仅存在当前浏览器中。</p>
          </section>
        </div>
        <section class="tool-panel tool-preview-panel">
          <template v-if="mode === 'spin'">
            <div class="tool-subheading"><h3>让转盘帮你决定</h3><span>{{ noRepeat ? '不重复抽取' : '每次独立抽取' }}</span></div>
            <div class="wheel-stage"><div class="wheel-wrap"><div class="wheel-pointer" aria-hidden="true"></div><div ref="disc" class="wheel-disc" :style="{ transform: `rotate(${rotation}deg)`, transition: animating ? `transform ${duration}ms cubic-bezier(.12,.72,.1,1)` : 'none' }"><canvas ref="canvas" width="720" height="720" aria-label="按权重分区的选择转盘"></canvas></div><button class="wheel-center" :disabled="spinning || !eligible.length" @click="spin">{{ spinning ? '选择中' : '开始' }}</button></div></div>
            <div class="wheel-result" aria-live="polite"><span>{{ spinning ? '转一转，让答案慢慢出现' : result ? '这次就选' : eligible.length ? '准备好了，点击开始' : choices.length ? '本轮已经全部抽完' : '先填写至少一个选项' }}</span><strong v-if="result">{{ result }}</strong></div>
            <div class="tool-actions"><button class="tool-button primary" :disabled="spinning || !eligible.length" @click="spin">{{ spinning ? '转盘转动中…' : result ? '再转一次' : '开始选择' }}</button><button v-if="noRepeat" class="tool-button" :disabled="spinning || !picked.length" @click="resetDraw">重新开始一轮</button></div>
            <div v-if="history.length" class="draw-history"><span>最近结果</span><span v-for="(item, index) in history" :key="index" class="history-chip">{{ item }}</span></div>
          </template>
          <template v-else>
            <div class="tool-subheading"><h3>随机分组</h3><span>{{ choices.length }} 位参与者</span></div>
            <div v-if="!groups.length" class="tool-empty">填写人员名单，选择组数后开始分组。</div>
            <div class="group-grid"><article v-for="(group, index) in groups" :key="index" class="group-card"><h4>第 {{ index + 1 }} 组 <small>{{ group.length }} 人</small></h4><span v-for="person in group" :key="person">{{ person }}</span></article></div>
            <div class="tool-actions"><button class="tool-button primary" :disabled="choices.length < 2" @click="makeGroups">{{ groups.length ? '重新分组' : '开始分组' }}</button><button v-if="groups.length" class="tool-button" @click="copy(groupText)">{{ justCopied ? '已复制' : '复制分组结果' }}</button></div>
          </template>
          <p v-if="actionError || copyError" class="tool-message error" role="alert">{{ actionError || copyError }}</p>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sample-buttons { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 16px; }.sample-buttons button { font-size: 10px; padding: 5px 8px; border-radius: 5px; color: var(--text-muted); background: var(--tag-bg); }
.weight-list { max-height: 230px; overflow: auto; margin: 18px 0 12px; }.weight-heading, .weight-row { display: flex; align-items: center; gap: 8px; }.weight-heading { justify-content: space-between; padding-bottom: 8px; color: var(--text-muted); font-size: 10px; }.weight-row { min-height: 37px; border-top: 1px solid var(--border-light); font-size: 11px; color: var(--text-secondary); }.weight-row > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }.weight-row small { color: var(--text-muted); }.weight-row input { width: 45px; padding: 4px; border: 1px solid var(--border); border-radius: 5px; color: var(--text-primary); background: var(--bg-input); font-size: 11px; text-align: center; }
.save-actions { display: flex; gap: 8px; margin-bottom: 12px; }
.wheel-stage { display: flex; justify-content: center; padding: 12px 0 4px; }.wheel-wrap { position: relative; width: min(100%, clamp(320px, 51dvh, 620px)); aspect-ratio: 1; }.wheel-disc { width: 100%; height: 100%; }.wheel-disc canvas { display: block; width: 100%; height: 100%; }.wheel-pointer { position: absolute; left: 50%; top: 1%; transform: translateX(-50%); z-index: 2; border-left: 12px solid transparent; border-right: 12px solid transparent; border-top: 30px solid var(--text-primary); filter: drop-shadow(0 2px 2px #0002); }.wheel-center { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 72px; height: 72px; border: 6px solid var(--bg-card); border-radius: 50%; background: var(--bg-elevated); color: var(--text-primary); box-shadow: 0 4px 18px #0002; font-size: 13px; }
.wheel-result { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 82px; margin-top: 8px; gap: 8px; text-align: center; }.wheel-result span { color: var(--text-muted); font-size: 12px; }.wheel-result strong { max-width: 100%; font-size: 25px; line-height: 1.5; color: var(--accent); overflow-wrap: anywhere; }
.draw-history { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px; padding-top: 18px; margin-top: 24px; border-top: 1px solid var(--border); font-size: 10px; color: var(--text-muted); }.history-chip { padding: 4px 8px; border-radius: 5px; background: var(--tag-bg); max-width: 100%; overflow-wrap: anywhere; }
.group-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }.group-card { padding: 16px; border: 1px solid var(--border); border-radius: 5px; background: var(--bg-input); }.group-card h4 { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; color: var(--accent); font-size: 13px; }.group-card small { color: var(--text-muted); font-size: 10px; font-weight: normal; }.group-card > span { display: block; padding: 4px 0; font-size: 12px; color: var(--text-secondary); overflow-wrap: anywhere; }
@media (max-width: 900px) { .tool-preview-panel { grid-row: 1; }.wheel-wrap { max-width: 330px; }.wheel-stage { padding-top: 0; } }
</style>
