import type { QueryResult, TableSnapshot } from '../types'

/** Minimal PySpark-like DataFrame wrapper over plain row objects (practice only). */
export class PracticeDF {
  rows: Record<string, unknown>[]
  columns: string[]

  constructor(rows: Record<string, unknown>[], columns: string[]) {
    this.rows = rows
    this.columns = columns
  }

  static fromSnapshot(table: TableSnapshot): PracticeDF {
    const rows = table.rows.map((row) => {
      const obj: Record<string, unknown> = {}
      table.columns.forEach((col, i) => {
        obj[col] = row[i]
      })
      return obj
    })
    return new PracticeDF(rows, [...table.columns])
  }

  select(...cols: string[]): PracticeDF {
    const columns = cols.length ? cols : this.columns
    const rows = this.rows.map((row) => {
      const next: Record<string, unknown> = {}
      columns.forEach((c) => {
        next[c] = row[c]
      })
      return next
    })
    return new PracticeDF(rows, columns)
  }

  filter(predicate: (row: Record<string, unknown>) => boolean): PracticeDF {
    return new PracticeDF(this.rows.filter(predicate), this.columns)
  }

  where(predicate: (row: Record<string, unknown>) => boolean): PracticeDF {
    return this.filter(predicate)
  }

  orderBy(col: string, ascending = true): PracticeDF {
    const rows = [...this.rows].sort((a, b) => {
      const av = a[col] as string | number | null
      const bv = b[col] as string | number | null
      if (av === bv) return 0
      if (av === null || av === undefined) return 1
      if (bv === null || bv === undefined) return -1
      if (av < bv) return ascending ? -1 : 1
      return ascending ? 1 : -1
    })
    return new PracticeDF(rows, this.columns)
  }

  limit(n: number): PracticeDF {
    return new PracticeDF(this.rows.slice(0, n), this.columns)
  }

  offset(n: number): PracticeDF {
    return new PracticeDF(this.rows.slice(n), this.columns)
  }

  distinct(): PracticeDF {
    const seen = new Set<string>()
    const rows = this.rows.filter((row) => {
      const key = JSON.stringify(row)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    return new PracticeDF(rows, this.columns)
  }

  toQueryResult(): QueryResult {
    return {
      columns: this.columns,
      rows: this.rows.map((row) => this.columns.map((c) => (row[c] ?? null) as string | number | null)),
    }
  }
}

/**
 * Very small sandboxed runner for Pandas/PySpark practice code.
 * Expects user to assign `result` to a PracticeDF, array of objects, or QueryResult-like value.
 * Real CPython Pandas is not loaded; helpers mimic common teaching patterns in JS.
 */
export function runPracticeScript(
  code: string,
  tables: TableSnapshot[],
  language: 'pandas' | 'pyspark',
): QueryResult {
  const scope: Record<string, unknown> = {
    PracticeDF,
    tables: Object.fromEntries(tables.map((t) => [t.name, PracticeDF.fromSnapshot(t)])),
  }

  tables.forEach((t) => {
    scope[t.name] = PracticeDF.fromSnapshot(t)
  })

  // Lightweight aliases so sample pandas-like code can call .head/.copy
  tables.forEach((t) => {
    const df = scope[t.name] as PracticeDF
    Object.assign(df, {
      head: (n = 5) => df.limit(n),
      copy: () => new PracticeDF([...df.rows.map((r) => ({ ...r }))], [...df.columns]),
      nlargest: (n: number, col: string) => df.orderBy(col, false).limit(n),
      nsmallest: (n: number, col: string) => df.orderBy(col, true).limit(n),
      query: (_expr: string) => df, // placeholder
    })
  })

  if (language === 'pyspark') {
    scope.F = {
      col: (c: string) => c,
      desc: (c: string) => ({ col: c, asc: false }),
      asc: (c: string) => ({ col: c, asc: true }),
    }
    scope.functions = scope.F
  }

  // Strip python imports / comments-only noise; map a tiny subset to JS
  let js = code
    .replace(/^\s*import\s+.+$/gm, '')
    .replace(/^\s*from\s+.+$/gm, '')
    .replace(/#.*$/gm, '')
    .replace(/"""[\s\S]*?"""/g, '')
    .replace(/'''[\s\S]*?'''/g, '')

  // Common pandas patterns → PracticeDF
  js = js.replace(/\.iloc\s*\[\s*\[(\d+)\]\s*\]/g, '.offset($1).limit(1)')
  js = js.replace(/\.iloc\s*\[\s*(\d+)\s*\]/g, '.offset($1).limit(1)')
  js = js.replace(/\[\[([^\]]+)\]\]/g, (_m, cols: string) => {
    const list = cols
      .split(',')
      .map((c) => c.trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean)
      .map((c) => `'${c}'`)
      .join(', ')
    return `.select(${list})`
  })

  // orderBy(F.desc("salary")) style
  js = js.replace(/\.orderBy\(\s*F\.desc\(\s*['"](\w+)['"]\s*\)\s*\)/g, '.orderBy("$1", false)')
  js = js.replace(/\.orderBy\(\s*F\.asc\(\s*['"](\w+)['"]\s*\)\s*\)/g, '.orderBy("$1", true)')
  js = js.replace(/\.orderBy\(\s*['"](\w+)['"]\s*\)/g, '.orderBy("$1", true)')

  // nlargest(2, 'salary') already attached on objects

  const runner = new Function(
    ...Object.keys(scope),
    `
      let result = null;
      ${js}
      return result;
    `,
  )

  const result = runner(...Object.values(scope))
  if (!result) {
    throw new Error('Assign your final DataFrame to `result` before running.')
  }
  if (result instanceof PracticeDF) return result.toQueryResult()
  if (Array.isArray(result)) {
    if (!result.length) return { columns: [], rows: [] }
    const columns = Object.keys(result[0] as object)
    return {
      columns,
      rows: result.map((row) => columns.map((c) => (row as Record<string, unknown>)[c] as string | number | null)),
    }
  }
  throw new Error('`result` must be a DataFrame (PracticeDF) or list of row objects.')
}
