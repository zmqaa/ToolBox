export const REACTION_ROUNDS = 5
export type ReactionPhase = 'idle' | 'waiting' | 'ready' | 'result' | 'early' | 'paused' | 'complete'
export interface ReactionState { phase: ReactionPhase; scores: number[]; last: number | null; earlyCount: number }
export interface ReactionClock {
  now: () => number
  delay: (callback: () => void, milliseconds: number) => number
  cancelDelay: (id: number) => void
  frame: (callback: () => void) => number
  cancelFrame: (id: number) => void
  random: () => number
  onChange: (state: ReactionState) => void
}
export function reactionSummary(results: readonly (number | null)[]) {
  const scores = results.filter((score): score is number => score !== null)
  if (!scores.length || scores.some(score => !Number.isFinite(score) || score < 0)) return null
  return { average: Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length), best: Math.min(...scores), rounds: scores.length }
}
export function createReactionGame(clock: ReactionClock) {
  let state: ReactionState = { phase: 'idle', scores: [], last: null, earlyCount: 0 }
  let timer: number | undefined
  let frame: number | undefined
  let readyAt = 0
  let generation = 0
  let disposed = false
  const snapshot = () => ({ ...state, scores: [...state.scores] })
  function notify() { if (!disposed) clock.onChange(snapshot()) }
  function cancel() {
    generation++
    if (timer !== undefined) clock.cancelDelay(timer)
    if (frame !== undefined) clock.cancelFrame(frame)
    timer = undefined; frame = undefined
  }
  function begin() {
    cancel()
    const run = generation
    state = { ...state, phase: 'waiting', last: null }
    notify()
    timer = clock.delay(() => {
      timer = undefined
      if (disposed || generation !== run) return
      frame = clock.frame(() => {
        frame = undefined
        if (disposed || generation !== run) return
        readyAt = clock.now()
        state = { ...state, phase: 'ready' }
        notify()
        timer = clock.delay(() => pause(), 10000)
      })
    }, 1200 + Math.floor(clock.random() * 2400))
  }
  function press() {
    if (disposed) return
    if (state.phase === 'waiting') {
      cancel()
      state = { ...state, phase: 'early', earlyCount: state.earlyCount + 1 }
      notify()
      return
    }
    if (state.phase === 'ready') {
      const milliseconds = Math.max(0, Math.round(clock.now() - readyAt))
      cancel()
      state = { ...state, scores: [...state.scores, milliseconds], last: milliseconds }
      state.phase = state.scores.length === REACTION_ROUNDS ? 'complete' : 'result'
      notify(); return
    }
    if (state.phase === 'complete') state = { phase: 'idle', scores: [], last: null, earlyCount: 0 }
    begin()
  }
  function pause() {
    if (disposed || !['waiting', 'ready'].includes(state.phase)) return
    cancel(); state = { ...state, phase: 'paused' }; notify()
  }
  function reset() {
    if (disposed) return
    cancel(); state = { phase: 'idle', scores: [], last: null, earlyCount: 0 }; notify()
  }
  function dispose() { cancel(); disposed = true }
  return { press, pause, reset, dispose, snapshot }
}
