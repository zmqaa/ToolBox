import type { JsonValue } from '@/types'

export type JsonDiffType = 'added' | 'removed' | 'changed'

export interface JsonDiffEntry {
  path: string
  type: JsonDiffType
  before?: JsonValue
  after?: JsonValue
}

function isObject(value: JsonValue): value is Record<string, JsonValue> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function childPath(path: string, key: string): string {
  if (/^[A-Za-z_$][\w$]*$/.test(key)) return `${path}.${key}`
  return `${path}[${JSON.stringify(key)}]`
}

function compareValues(before: JsonValue, after: JsonValue, path: string, result: JsonDiffEntry[]) {
  if (Object.is(before, after)) return

  if (Array.isArray(before) && Array.isArray(after)) {
    const length = Math.max(before.length, after.length)
    for (let index = 0; index < length; index += 1) {
      const itemPath = `${path}[${index}]`
      if (index >= before.length) {
        result.push({ path: itemPath, type: 'added', after: after[index] })
      } else if (index >= after.length) {
        result.push({ path: itemPath, type: 'removed', before: before[index] })
      } else {
        compareValues(before[index], after[index], itemPath, result)
      }
    }
    return
  }

  if (isObject(before) && isObject(after)) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)])
    for (const key of keys) {
      const pathForKey = childPath(path, key)
      const hasBefore = Object.prototype.hasOwnProperty.call(before, key)
      const hasAfter = Object.prototype.hasOwnProperty.call(after, key)

      if (!hasBefore) {
        result.push({ path: pathForKey, type: 'added', after: after[key] })
      } else if (!hasAfter) {
        result.push({ path: pathForKey, type: 'removed', before: before[key] })
      } else {
        compareValues(before[key], after[key], pathForKey, result)
      }
    }
    return
  }

  result.push({ path, type: 'changed', before, after })
}

export function diffJson(before: JsonValue, after: JsonValue): JsonDiffEntry[] {
  const result: JsonDiffEntry[] = []
  compareValues(before, after, '$', result)
  return result
}

export function displayJsonValue(value: JsonValue | undefined): string {
  if (value === undefined) return '—'
  return JSON.stringify(value)
}
