import pg from 'pg'
import { postgresSeedSql } from '../../src/data/postgresSeed'

const { Pool } = pg

let pool: pg.Pool | null = null

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim() || process.env.SUPABASE_DB_URL?.trim())
}

export function getPool(): pg.Pool {
  const connectionString =
    process.env.DATABASE_URL?.trim() || process.env.SUPABASE_DB_URL?.trim()
  if (!connectionString) {
    throw new Error('DATABASE_URL (or SUPABASE_DB_URL) is not configured')
  }
  if (!pool) {
    pool = new Pool({
      connectionString,
      ssl: connectionString.includes('localhost') ? false : { rejectUnauthorized: false },
      max: 4,
      statement_timeout: 8000,
      query_timeout: 8000,
    })
  }
  return pool
}

export type CellValue = string | number | null | boolean

export interface QueryResult {
  columns: string[]
  rows: CellValue[][]
}

export interface TableSnapshot {
  name: string
  columns: string[]
  rows: CellValue[][]
}

function normalizeCell(value: unknown): CellValue {
  if (value === null || value === undefined) return null
  if (typeof value === 'bigint') return Number(value)
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'object') return JSON.stringify(value)
  if (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') {
    return value
  }
  return String(value)
}

async function snapshotTables(client: pg.PoolClient): Promise<TableSnapshot[]> {
  const names = await client.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables WHERE schemaname = current_schema() ORDER BY tablename`,
  )
  const tables: TableSnapshot[] = []
  for (const { tablename } of names.rows) {
    const snap = await client.query(`SELECT * FROM "${tablename.replace(/"/g, '""')}" LIMIT 200`)
    tables.push({
      name: tablename,
      columns: snap.fields.map((f) => f.name),
      rows: snap.rows.map((row) =>
        snap.fields.map((f) => normalizeCell((row as Record<string, unknown>)[f.name])),
      ),
    })
  }
  return tables
}

function runSqlStatements(
  client: pg.PoolClient,
  sql: string,
): Promise<QueryResult | null> {
  return (async () => {
    const statements = splitStatements(sql)
    let last: QueryResult | null = null
    for (const statement of statements) {
      const res = await client.query(statement)
      if (res.fields?.length) {
        last = {
          columns: res.fields.map((f) => f.name),
          rows: res.rows.map((row) =>
            res.fields.map((f) => normalizeCell((row as Record<string, unknown>)[f.name])),
          ),
        }
      }
    }
    return last
  })()
}

export async function runIsolatedQuery(
  sql: string,
  mode: 'challenge' | 'sandbox' | 'bootstrap',
  options?: { extraSetupSql?: string; includeTables?: boolean },
): Promise<{ result: QueryResult | null; tables?: TableSnapshot[] }> {
  const client = await getPool().connect()
  const schema = `practice_${process.pid}_${Date.now().toString(36)}`
  try {
    await client.query('BEGIN')
    await client.query(`SET LOCAL statement_timeout = '8s'`)
    // Ephemeral schema so we never DROP/seed over real public app tables
    await client.query(`CREATE SCHEMA "${schema}"`)
    await client.query(`SET LOCAL search_path TO "${schema}"`)
    await client.query(postgresSeedSql)
    if (options?.extraSetupSql?.trim()) {
      await client.query(options.extraSetupSql)
    }

    let last: QueryResult | null = null
    if (sql.trim()) {
      last = await runSqlStatements(client, sql)
    }

    const wantTables = mode === 'sandbox' || mode === 'bootstrap' || options?.includeTables
    const tables = wantTables ? await snapshotTables(client) : undefined

    await client.query('ROLLBACK')
    return { result: last, tables }
  } catch (err) {
    try {
      await client.query('ROLLBACK')
    } catch {
      /* ignore */
    }
    throw err
  } finally {
    client.release()
  }
}

function splitStatements(sql: string): string[] {
  const parts: string[] = []
  let current = ''
  let inSingle = false
  let inDouble = false
  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i]
    const prev = sql[i - 1]
    if (ch === "'" && !inDouble && prev !== '\\') inSingle = !inSingle
    else if (ch === '"' && !inSingle && prev !== '\\') inDouble = !inDouble
    if (ch === ';' && !inSingle && !inDouble) {
      if (current.trim()) parts.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  if (current.trim()) parts.push(current.trim())
  return parts.length ? parts : [sql.trim()]
}

export function resultsEqual(
  actual: QueryResult,
  expected: QueryResult,
  orderSensitive: boolean,
): boolean {
  if (actual.columns.length !== expected.columns.length) return false
  const colsMatch = actual.columns.every(
    (col, i) => col.toLowerCase() === expected.columns[i].toLowerCase(),
  )
  if (!colsMatch) return false
  if (actual.rows.length !== expected.rows.length) return false

  const normalize = (value: CellValue) => {
    if (value === null || value === undefined) return null
    if (typeof value === 'number') return Number(value)
    if (typeof value === 'boolean') return value ? 1 : 0
    const asNum = Number(value)
    if (!Number.isNaN(asNum) && String(value).trim() !== '') return asNum
    return String(value)
  }

  const rowKey = (row: CellValue[]) => JSON.stringify(row.map(normalize))

  if (orderSensitive) {
    for (let r = 0; r < expected.rows.length; r += 1) {
      for (let c = 0; c < expected.columns.length; c += 1) {
        if (normalize(actual.rows[r][c]) !== normalize(expected.rows[r][c])) return false
      }
    }
    return true
  }

  const counts = new Map<string, number>()
  for (const row of expected.rows) {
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

export function sqlHasOrderBy(sql: string): boolean {
  return /\bORDER\s+BY\b/i.test(sql)
}

export function classifyDbError(err: unknown): { message: string; code?: string } {
  const message = err instanceof Error ? err.message : String(err)
  if (/password authentication failed/i.test(message)) {
    return {
      message:
        'Postgres password rejected. In Supabase → Settings → Database, copy a fresh Connection string (URI) into DATABASE_URL (reset DB password if needed).',
      code: 'DB_AUTH',
    }
  }
  if (/ECONNREFUSED|ENOTFOUND|timeout/i.test(message)) {
    return { message: `Cannot reach Postgres: ${message}`, code: 'DB_NETWORK' }
  }
  return { message }
}
