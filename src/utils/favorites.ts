import { defaultFavoritePaths, tools } from '@/config/tools'

export function normalizeFavorites(value: unknown): string[] {
  if (!Array.isArray(value)) return [...defaultFavoritePaths]
  const available = new Set(tools.map(tool => tool.path))
  return [...new Set(value.filter((item): item is string => typeof item === 'string' && available.has(item)))]
}
