export type SqlDialect = 'postgresql' | 'mysql'

const DIALECT_KEY = 'querylab_sql_dialect'

export function loadDialect(): SqlDialect {
  const raw = localStorage.getItem(DIALECT_KEY)
  return raw === 'mysql' ? 'mysql' : 'postgresql'
}

export function saveDialect(dialect: SqlDialect) {
  localStorage.setItem(DIALECT_KEY, dialect)
}

export const dialectLabels: Record<SqlDialect, string> = {
  postgresql: 'PostgreSQL (live)',
  mysql: 'MySQL (translated)',
}

/**
 * Convert reference/solution SQL (usually PostgreSQL-flavored) into the
 * dialect the learner selected — for display in the solution panel.
 */
export function formatSolutionForDialect(sql: string, dialect: SqlDialect): string {
  let out = sql.trim()
  if (dialect === 'postgresql') return out

  out = out.replace(/::\w+/g, '')
  out = out.replace(/ILIKE/gi, 'LIKE')
  out = out.replace(
    /CURRENT_DATE\s*-\s*INTERVAL\s+'(\d+)\s+months?'/gi,
    'DATE_SUB(CURDATE(), INTERVAL $1 MONTH)',
  )
  out = out.replace(
    /CURRENT_DATE\s*-\s*INTERVAL\s+'(\d+)\s+days?'/gi,
    'DATE_SUB(CURDATE(), INTERVAL $1 DAY)',
  )
  out = out.replace(/INTERVAL\s+'(\d+)\s+months?'/gi, 'INTERVAL $1 MONTH')
  out = out.replace(/INTERVAL\s+'(\d+)\s+days?'/gi, 'INTERVAL $1 DAY')
  out = out.replace(/STRING_AGG\s*\(([^,]+),\s*([^)]+)\)/gi, 'GROUP_CONCAT($1 SEPARATOR $2)')
  out = out.replace(/BOOL_OR\s*\(/gi, 'MAX(')
  out = out.replace(/BOOL_AND\s*\(/gi, 'MIN(')
  out = out.replace(
    /PERCENTILE_CONT\s*\(\s*0\.5\s*\)\s*WITHIN\s+GROUP\s*\(\s*ORDER\s+BY\s+([^)]+)\)/gi,
    'AVG($1) /* median approx in MySQL demo */',
  )
  out = out.replace(/TRUE/gi, '1')
  out = out.replace(/FALSE/gi, '0')
  return out
}

/**
 * Translate MySQL-flavored learner SQL to PostgreSQL for the live engine.
 */
export function adaptMysqlToPostgres(sql: string): string {
  let out = sql.trim().replace(/;+\s*$/, '')
  out = out.replace(/CURDATE\(\)/gi, 'CURRENT_DATE')
  out = out.replace(/NOW\(\)/gi, 'CURRENT_TIMESTAMP')
  out = out.replace(
    /DATE_SUB\s*\(\s*CURRENT_DATE\s*,\s*INTERVAL\s+(\d+)\s+MONTH\s*\)/gi,
    `(CURRENT_DATE - INTERVAL '$1 months')`,
  )
  out = out.replace(
    /DATE_SUB\s*\(\s*CURRENT_DATE\s*,\s*INTERVAL\s+(\d+)\s+DAY\s*\)/gi,
    `(CURRENT_DATE - INTERVAL '$1 days')`,
  )
  out = out.replace(
    /DATE_SUB\s*\(\s*CURDATE\(\)\s*,\s*INTERVAL\s+(\d+)\s+MONTH\s*\)/gi,
    `(CURRENT_DATE - INTERVAL '$1 months')`,
  )
  out = out.replace(
    /DATE_SUB\s*\(\s*CURDATE\(\)\s*,\s*INTERVAL\s+(\d+)\s+DAY\s*\)/gi,
    `(CURRENT_DATE - INTERVAL '$1 days')`,
  )
  out = out.replace(
    /GROUP_CONCAT\s*\(([^)]+)\s+SEPARATOR\s+([^)]+)\)/gi,
    'STRING_AGG($1::text, $2)',
  )
  out = out.replace(/IFNULL\s*\(/gi, 'COALESCE(')
  out = out.replace(/`([^`]+)`/g, '"$1"')
  out = out.replace(/\bLIMIT\s+(\d+)\s*,\s*(\d+)\b/gi, 'LIMIT $2 OFFSET $1')
  return out
}

/**
 * Adapt SQL for the in-browser sql.js step visualizer (SQLite).
 * Prefer Postgres API for grading; this is only for client-side explain probes.
 */
export function adaptSqlForEngine(sql: string, dialect: SqlDialect): string {
  let out = dialect === 'mysql' ? adaptMysqlToPostgres(sql) : sql.trim().replace(/;+\s*$/, '')

  out = out.replace(/::\w+/g, '')
  out = out.replace(/ILIKE/gi, 'LIKE')
  out = out.replace(/CURRENT_DATE/gi, `date('now')`)
  out = out.replace(/CURRENT_TIMESTAMP/gi, `datetime('now')`)
  out = out.replace(/NOW\(\)/gi, `datetime('now')`)

  out = out.replace(
    /date\('now'\)\s*-\s*INTERVAL\s+'(\d+)\s+months?'/gi,
    (_m, n) => `date('now', '-${n} months')`,
  )
  out = out.replace(
    /date\('now'\)\s*-\s*INTERVAL\s+'(\d+)\s+days?'/gi,
    (_m, n) => `date('now', '-${n} days')`,
  )
  out = out.replace(/INTERVAL\s+'(\d+)\s+months?'/gi, (_m, n) => `'-${n} months'`)
  out = out.replace(/INTERVAL\s+'(\d+)\s+days?'/gi, (_m, n) => `'-${n} days'`)
  out = out.replace(/INTERVAL\s+'(\d+)\s+minutes?'/gi, (_m, n) => `'-${n} minutes'`)

  out = out.replace(/STRING_AGG\s*\(([^,]+),\s*([^)]+)\)/gi, 'GROUP_CONCAT($1, $2)')
  out = out.replace(/BOOL_OR\s*\(/gi, 'MAX(')
  out = out.replace(/BOOL_AND\s*\(/gi, 'MIN(')

  out = out.replace(
    /EXTRACT\s*\(\s*DOW\s+FROM\s+([^)]+)\)/gi,
    `CAST(strftime('%w', $1) AS INTEGER)`,
  )
  out = out.replace(
    /EXTRACT\s*\(\s*YEAR\s+FROM\s+([^)]+)\)/gi,
    `CAST(strftime('%Y', $1) AS INTEGER)`,
  )
  out = out.replace(
    /EXTRACT\s*\(\s*MONTH\s+FROM\s+([^)]+)\)/gi,
    `CAST(strftime('%m', $1) AS INTEGER)`,
  )
  out = out.replace(
    /EXTRACT\s*\(\s*DAY\s+FROM\s+([^)]+)\)/gi,
    `CAST(strftime('%d', $1) AS INTEGER)`,
  )

  out = out.replace(/DATE_TRUNC\s*\(\s*'day'\s*,\s*([^)]+)\)/gi, `date($1)`)
  out = out.replace(/DATE_TRUNC\s*\(\s*'month'\s*,\s*([^)]+)\)/gi, `strftime('%Y-%m-01', $1)`)
  out = out.replace(/DATE_TRUNC\s*\(\s*'year'\s*,\s*([^)]+)\)/gi, `strftime('%Y-01-01', $1)`)

  out = normalizeLimitOffset(out)
  return out
}

/** @deprecated use adaptMysqlToPostgres + Postgres API */
export const adaptSqlForSqlite = adaptSqlForEngine

function normalizeLimitOffset(sql: string): string {
  let out = sql
  out = out.replace(
    /\bOFFSET\s+(\d+)\s+ROWS?\s+FETCH\s+(?:NEXT|FIRST)\s+(\d+)\s+ROWS?\s+ONLY\b/gi,
    'LIMIT $2 OFFSET $1',
  )
  out = out.replace(/\bFETCH\s+(?:NEXT|FIRST)\s+(\d+)\s+ROWS?\s+ONLY\b/gi, 'LIMIT $1')
  out = out.replace(/\bOFFSET\s+(\d+)\s+LIMIT\s+(\d+)\b/gi, 'LIMIT $2 OFFSET $1')
  out = out.replace(/\bOFFSET\s+(\d+)\b(?!\s+LIMIT)/gi, (match, offset, offsetIndex, full) => {
    const before = full.slice(Math.max(0, offsetIndex - 40), offsetIndex)
    if (/\bLIMIT\s+-?\d+\s*$/i.test(before.trimEnd())) return match
    return `LIMIT -1 OFFSET ${offset}`
  })
  return out
}

export function sqlHasOrderBy(sql: string): boolean {
  return /\bORDER\s+BY\b/i.test(sql)
}
