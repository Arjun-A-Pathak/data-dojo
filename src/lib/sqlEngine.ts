import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import type { CellValue, QueryResult, TableSnapshot } from '../types'
import { sqlHasOrderBy } from './sqlDialect'

let SQL: SqlJsStatic | null = null

export async function loadSqlJs(): Promise<SqlJsStatic> {
  if (SQL) return SQL
  SQL = await initSqlJs({
    locateFile: (file) => `/${file}`,
  })
  return SQL
}

export async function createDatabase(setupSql?: string): Promise<Database> {
  const sqlJs = await loadSqlJs()
  const db = new sqlJs.Database()
  if (setupSql?.trim()) {
    db.run(setupSql)
  }
  return db
}

export function runStatements(db: Database, sql: string): QueryResult | null {
  const trimmed = sql.trim()
  if (!trimmed) return null

  const statements = db.exec(trimmed)
  if (!statements.length) return null

  const last = statements[statements.length - 1]
  return {
    columns: last.columns,
    rows: last.values as CellValue[][],
  }
}

export function runQuery(db: Database, sql: string): QueryResult {
  const statements = db.exec(sql)
  if (!statements.length) {
    return { columns: [], rows: [] }
  }
  const last = statements[statements.length - 1]
  return {
    columns: last.columns,
    rows: last.values as CellValue[][],
  }
}

export function listTables(db: Database): string[] {
  const result = db.exec(
    `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name`,
  )
  if (!result.length) return []
  return result[0].values.map((row) => String(row[0]))
}

export function getTableSnapshot(db: Database, tableName: string): TableSnapshot {
  const safe = tableName.replace(/"/g, '""')
  const result = runQuery(db, `SELECT * FROM "${safe}"`)
  return {
    name: tableName,
    columns: result.columns,
    rows: result.rows,
  }
}

export function getAllTableSnapshots(db: Database): TableSnapshot[] {
  return listTables(db).map((name) => getTableSnapshot(db, name))
}

function normalizeCell(value: CellValue) {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return Number(value)
  if (typeof value === 'boolean') return value ? 1 : 0
  const asNum = Number(value)
  if (!Number.isNaN(asNum) && String(value).trim() !== '') return asNum
  return String(value)
}

function rowKey(row: CellValue[]) {
  return JSON.stringify(row.map(normalizeCell))
}

/**
 * Compare query results. When orderSensitive is false (default when neither
 * query uses ORDER BY), rows are compared as a multiset.
 */
export function resultsEqual(
  actual: QueryResult,
  expectedColumns: string[],
  expectedRows: CellValue[][],
  orderSensitive = true,
): boolean {
  if (actual.columns.length !== expectedColumns.length) return false
  const colsMatch = actual.columns.every(
    (col, i) => col.toLowerCase() === expectedColumns[i].toLowerCase(),
  )
  if (!colsMatch) return false
  if (actual.rows.length !== expectedRows.length) return false

  if (orderSensitive) {
    for (let r = 0; r < expectedRows.length; r += 1) {
      for (let c = 0; c < expectedColumns.length; c += 1) {
        if (normalizeCell(actual.rows[r][c]) !== normalizeCell(expectedRows[r][c])) {
          return false
        }
      }
    }
    return true
  }

  const counts = new Map<string, number>()
  for (const row of expectedRows) {
    const key = rowKey(row)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  for (const row of actual.rows) {
    const key = rowKey(row)
    const n = counts.get(key)
    if (!n) return false
    if (n === 1) counts.delete(key)
    else counts.set(key, n - 1)
  }
  return counts.size === 0
}

export function resultsEqualQueries(
  actual: QueryResult,
  expected: QueryResult,
  actualSql: string,
  expectedSql: string,
): boolean {
  const orderSensitive = sqlHasOrderBy(actualSql) || sqlHasOrderBy(expectedSql)
  return resultsEqual(actual, expected.columns, expected.rows, orderSensitive)
}
