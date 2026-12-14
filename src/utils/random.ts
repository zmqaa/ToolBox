export function randomUnit(): number {
  const values = new Uint32Array(1)
  crypto.getRandomValues(values)
  return values[0] / 0x100000000
}

export function randomInteger(size: number): number {
  if (!Number.isInteger(size) || size < 1 || size > 0x100000000) throw new Error('随机范围无效')
  const values = new Uint32Array(1)
  const limit = Math.floor(0x100000000 / size) * size
  do { crypto.getRandomValues(values) } while (values[0] >= limit)
  return values[0] % size
}

export function shuffle<T>(items: readonly T[]): T[] {
  const output = [...items]
  for (let i = output.length - 1; i > 0; i--) {
    const j = randomInteger(i + 1)
    ;[output[i], output[j]] = [output[j], output[i]]
  }
  return output
}
