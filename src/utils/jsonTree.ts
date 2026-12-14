import type { JsonValue } from '@/types'

export interface JsonTreeRow {
  id: string
  key: string | null
  value: JsonValue
  depth: number
  closing: boolean
  expandable: boolean
  expanded: boolean
  count: number
}

export function flattenJsonTree(value: JsonValue, overrides: ReadonlyMap<string, boolean>, depthLimit = 3): JsonTreeRow[] {
  const rows: JsonTreeRow[] = []
  const stack = [{ id: '$', key: null as string | null, value, depth: 0, closing: false }]
  while (stack.length) {
    const item = stack.pop()!
    const expandable = item.value !== null && typeof item.value === 'object'
    const expanded = !item.closing && expandable && (overrides.get(item.id) ?? item.depth < depthLimit)
    const count = !item.closing && expandable ? (Array.isArray(item.value) ? item.value.length : Object.keys(item.value!).length) : 0
    rows.push({ ...item, expandable, expanded, count })
    if (item.closing || !expanded || !expandable) continue
    stack.push({ ...item, id: `${item.id}:close`, closing: true })
    const entries = Object.entries(item.value!) as [string, JsonValue][]
    for (let index = entries.length - 1; index >= 0; index--) {
      const [key, child] = entries[index]
      stack.push({ id: `${item.id}/${JSON.stringify(key)}`, key, value: child, depth: item.depth + 1, closing: false })
    }
  }
  return rows
}
