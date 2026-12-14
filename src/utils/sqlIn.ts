// 保留原始数字串，避免长 ID 转成 JavaScript 数字时丢失精度。
export function parseIdColumn(input: string) {
  const rows = input.split(/\r\n?|\n/).map(line => line.trim()).filter(Boolean)
  const table = rows.some(line => /^\|\s*:?-+:?\s*\|$/.test(line))
  const values = rows.map(line => {
    if (table && line.startsWith('|') && line.endsWith('|')) return line.slice(1, -1).trim()
    return line
  }).filter(value => value && !(table && /^:?-+:?$/.test(value)))

  if (values.length > 1 && /^id$/i.test(values[0])) values.shift()
  const unique = [...new Set(values)]
  const needsQuotes = values.some(value => !/^(0|[1-9]\d*)$/.test(value))
  return { values, unique, needsQuotes }
}

export function formatSqlIn(column: ReturnType<typeof parseIdColumn>, quote: boolean, dedupe: boolean, prefix: boolean) {
  const values = dedupe ? column.unique : column.values
  if (!values.length) return ''
  const items = quote || column.needsQuotes
    ? values.map(value => "'" + value.replace(/\\/g, '\\\\').replace(/'/g, "''") + "'")
    : values
  return (prefix ? 'IN ' : '') + '(' + items.join(', ') + ')'
}
