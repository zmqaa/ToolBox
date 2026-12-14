/**
 * 密码生成器
 * 支持：
 * - 可调长度、字符集（大写/小写/数字/符号）
 * - 排除易混淆字符（0/O、1/l/I）
 * - 批量生成
 * - 强度指示
 */

export interface PasswordOptions {
  length: number
  upper: boolean
  lower: boolean
  digits: boolean
  symbols: boolean
  excludeAmbiguous: boolean
  count: number
}

export type Strength = 'weak' | 'fair' | 'good' | 'strong'

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const LOWER = 'abcdefghijklmnopqrstuvwxyz'
const DIGITS = '0123456789'
const SYMBOLS = '!@#$%^&*()_+-=[]{}|;:,.<>?'
const AMBIGUOUS = '0O1lI'

function randomIndex(size: number): number {
  const values = new Uint32Array(1)
  const limit = Math.floor(0x100000000 / size) * size
  do {
    crypto.getRandomValues(values)
  } while (values[0] >= limit)
  return values[0] % size
}

export function passwordCharacterGroups(opts: PasswordOptions): string[] {
  return [opts.upper ? UPPER : '', opts.lower ? LOWER : '', opts.digits ? DIGITS : '', opts.symbols ? SYMBOLS : '']
    .map(group => opts.excludeAmbiguous ? [...group].filter(c => !AMBIGUOUS.includes(c)).join('') : group)
    .filter(Boolean)
}

export function generatePasswords(opts: PasswordOptions): string[] {
  const groups = passwordCharacterGroups(opts)
  if (!groups.length) return []
  if (!Number.isInteger(opts.length) || opts.length < groups.length || opts.length > 128) {
    throw new Error(`密码长度应为 ${groups.length} 到 128 的整数`)
  }
  if (!Number.isInteger(opts.count) || opts.count < 1 || opts.count > 100) {
    throw new Error('生成数量应为 1 到 100 的整数')
  }
  const pool = groups.join('')
  return Array.from({ length: opts.count }, () => {
    const chars = groups.map(group => group[randomIndex(group.length)])
    while (chars.length < opts.length) chars.push(pool[randomIndex(pool.length)])
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomIndex(i + 1)
      ;[chars[i], chars[j]] = [chars[j], chars[i]]
    }
    return chars.join('')
  })
}

/** 评估密码强度 */
export function evaluateStrength(password: string): { level: Strength; score: number } {
  let score = 0
  if (!password) return { level: 'weak', score: 0 }

  score += Math.min(password.length * 4, 40)          // 长度贡献
  if (/[A-Z]/.test(password)) score += 10
  if (/[a-z]/.test(password)) score += 10
  if (/\d/.test(password)) score += 10
  if (/[^A-Za-z0-9]/.test(password)) score += 15
  // 混合度奖励
  const types = [/[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(password)).length
  score += types * 5

  let level: Strength
  if (score >= 80) level = 'strong'
  else if (score >= 55) level = 'good'
  else if (score >= 30) level = 'fair'
  else level = 'weak'

  return { level, score: Math.min(100, score) }
}

export const STRENGTH_COLORS: Record<Strength, string> = {
  weak: '#dc2626',
  fair: '#f59e0b',
  good: '#10b981',
  strong: '#047857',
}

export const STRENGTH_LABELS: Record<Strength, string> = {
  weak: '弱',
  fair: '一般',
  good: '好',
  strong: '强',
}
