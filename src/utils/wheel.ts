import { randomUnit, shuffle } from '@/utils/random'

export interface WheelChoice { label: string; weight: number }
export function parseChoices(text: string, weights: Record<string, number> = {}): WheelChoice[] {
  const labels = [...new Set(text.split(/\r?\n/).map(line => line.trim()).filter(Boolean))]
  if (labels.length > 32) throw new Error('一次最多支持 32 个不同选项')
  if (labels.some(label => label.length > 40)) throw new Error('每个选项最多 40 个字符，请适当缩短')
  return labels.map(label => {
    const weight = Object.prototype.hasOwnProperty.call(weights, label) ? Number(weights[label]) : 1
    if (!Number.isInteger(weight) || weight < 1 || weight > 100) throw new Error('权重应为 1 到 100 的整数')
    return { label, weight }
  })
}

export function weightedChoice(choices: readonly WheelChoice[], random = randomUnit()): number {
  if (!choices.length) throw new Error('请至少填写一个选项')
  if (!(random >= 0 && random < 1)) throw new Error('随机数超出有效范围')
  if (choices.some(choice => !Number.isFinite(choice.weight) || choice.weight <= 0)) throw new Error('选项权重无效')
  const total = choices.reduce((sum, choice) => sum + choice.weight, 0)
  let cursor = random * total
  for (let index = 0; index < choices.length; index++) {
    cursor -= choices[index].weight
    if (cursor < 0) return index
  }
  return choices.length - 1
}

export function wheelSegments(choices: readonly WheelChoice[]) {
  const total = choices.reduce((sum, choice) => sum + choice.weight, 0)
  let position = 0
  return choices.map(choice => {
    const start = position
    position += choice.weight / total * 360
    return { ...choice, start, end: position, center: (start + position) / 2 }
  })
}

export function landingRotation(current: number, center: number, turns = 5): number {
  const offset = ((-center - current) % 360 + 360) % 360
  return current + turns * 360 + offset
}

export function splitGroups<T>(items: readonly T[], count: number): T[][] {
  if (!Number.isInteger(count) || count < 2 || count > items.length) throw new Error('组数应在 2 和人数之间')
  const groups: T[][] = Array.from({ length: count }, () => [])
  shuffle(items).forEach((item, index) => groups[index % count].push(item))
  return groups
}
