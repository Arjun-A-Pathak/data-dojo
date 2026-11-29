/** Canonical practice tables from the shared seed schema. */
export const KNOWN_TABLES = [
  'employees',
  'departments',
  'customers',
  'orders',
  'order_items',
  'products',
  'sales',
  'logins',
  'reviews',
  'bookings',
  'readings',
  'stock_prices',
  'purchases',
  'returns',
  'table_a',
  'table_b',
  'users',
  'events',
  'companies',
  'web_requests',
  'sales_wide',
  'people',
] as const

const KNOWN_SET = new Set<string>(KNOWN_TABLES)

const TITLE_HINTS: Array<{ pattern: RegExp; tables: string[] }> = [
  { pattern: /\bemployee/i, tables: ['employees'] },
  { pattern: /\bdepartment/i, tables: ['departments'] },
  { pattern: /\bcustomer/i, tables: ['customers'] },
  { pattern: /\border[_\s]?item/i, tables: ['order_items'] },
  { pattern: /\border/i, tables: ['orders'] },
  { pattern: /\bproduct/i, tables: ['products'] },
  { pattern: /\bsale/i, tables: ['sales'] },
  { pattern: /\blogin/i, tables: ['logins'] },
  { pattern: /\breview|rating/i, tables: ['reviews'] },
  { pattern: /\bbooking/i, tables: ['bookings'] },
  { pattern: /\breading|sensor|forward fill/i, tables: ['readings'] },
  { pattern: /\bstock/i, tables: ['stock_prices'] },
  { pattern: /\bpurchase/i, tables: ['purchases'] },
  { pattern: /\breturn/i, tables: ['returns'] },
  { pattern: /\bweb request|response time/i, tables: ['web_requests'] },
  { pattern: /\bcompan/i, tables: ['companies'] },
  { pattern: /\bfull name|people\b/i, tables: ['people'] },
  { pattern: /\bunpivot|sales_wide|monthly sales/i, tables: ['sales_wide'] },
  { pattern: /\btable_a|table a\b/i, tables: ['table_a'] },
  { pattern: /\btable_b|table b\b/i, tables: ['table_b'] },
]

/**
 * Infer which seed tables a question needs from its solution SQL (preferred)
 * and title/prompt hints as a fallback.
 */
export function inferRelatedTables(input: {
  solutionSql?: string
  title?: string
  prompt?: string
  relatedTables?: string[]
}): string[] {
  if (input.relatedTables?.length) {
    return uniqueExisting(input.relatedTables)
  }

  const fromSql = extractTablesFromSql(input.solutionSql ?? '')
  if (fromSql.length) return fromSql

  const text = `${input.title ?? ''}\n${input.prompt ?? ''}`
  const fromTitle = new Set<string>()
  for (const hint of TITLE_HINTS) {
    if (hint.pattern.test(text)) {
      hint.tables.forEach((t) => fromTitle.add(t))
    }
  }
  return uniqueExisting([...fromTitle])
}

function extractTablesFromSql(sql: string): string[] {
  const found = new Set<string>()
  const patterns = [
    /\b(?:from|join|into|update|table)\s+([a-z_][a-z0-9_]*)/gi,
    /\b(?:from|join)\s+"([a-z_][a-z0-9_]*)"/gi,
  ]
  for (const pattern of patterns) {
    let match: RegExpExecArray | null
    while ((match = pattern.exec(sql)) !== null) {
      const name = match[1].toLowerCase()
      if (KNOWN_SET.has(name)) found.add(name)
    }
  }
  return uniqueExisting([...found])
}

function uniqueExisting(names: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const name of names) {
    const key = name.toLowerCase()
    if (!KNOWN_SET.has(key) || seen.has(key)) continue
    seen.add(key)
    out.push(key)
  }
  return out
}

export function filterTableSnapshots<T extends { name: string }>(
  tables: T[],
  related: string[],
): T[] {
  if (!related.length) return tables
  const allow = new Set(related.map((n) => n.toLowerCase()))
  const filtered = tables.filter((t) => allow.has(t.name.toLowerCase()))
  return filtered.length ? filtered : tables
}
