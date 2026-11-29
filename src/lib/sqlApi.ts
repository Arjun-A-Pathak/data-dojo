import type { QueryResult, TableSnapshot } from '../types'
import { getSupabase, isSupabaseConfigured } from './supabaseClient'
import type { SqlDialect } from './sqlDialect'

export type SqlRunMode = 'challenge' | 'sandbox' | 'bootstrap'

export interface SqlRunResponse {
  result: QueryResult | null
  expected?: QueryResult | null
  match?: boolean | null
  tables?: TableSnapshot[]
  engine?: string
  error?: string
  code?: string
}

export function isSqlApiConfigured(): boolean {
  const flag = import.meta.env.VITE_SQL_API_URL as string | undefined
  if (flag === 'off') return false
  return true
}

async function authHeader(): Promise<Record<string, string>> {
  if (!isSupabaseConfigured()) return {}
  const { data } = await getSupabase().auth.getSession()
  const token = data.session?.access_token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function postSql(body: Record<string, unknown>): Promise<SqlRunResponse> {
  if (!isSqlApiConfigured()) {
    return { result: null, error: 'SQL API disabled', code: 'NO_DATABASE' }
  }

  const base = (import.meta.env.VITE_SQL_API_URL as string | undefined)?.replace(/\/$/, '') || ''
  const url = `${base}/api/sql/run`

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await authHeader()),
      },
      body: JSON.stringify(body),
    })

    const text = await res.text()
    let data: SqlRunResponse
    try {
      data = JSON.parse(text) as SqlRunResponse
    } catch {
      return {
        result: null,
        error: 'Practice engine is unavailable. Try again in a moment.',
        code: 'NO_DATABASE',
      }
    }

    if (!res.ok) {
      return {
        result: null,
        error: data.error || `SQL API error (${res.status})`,
        code: data.code || (res.status === 503 ? 'NO_DATABASE' : undefined),
        tables: data.tables,
        expected: data.expected,
      }
    }
    return data
  } catch (err) {
    return {
      result: null,
      error: err instanceof Error ? err.message : 'Network error',
      code: 'NO_DATABASE',
    }
  }
}

export async function runSqlOnServer(options: {
  sql: string
  solutionSql?: string
  mode: Exclude<SqlRunMode, 'bootstrap'>
  dialect: SqlDialect
  extraSetupSql?: string
}): Promise<SqlRunResponse> {
  return postSql({
    sql: options.sql,
    solutionSql: options.solutionSql,
    mode: options.mode,
    dialect: options.dialect,
    extraSetupSql: options.extraSetupSql,
  })
}

/** Seed Postgres practice schema and return table snapshots (+ expected if solutionSql given). */
export async function bootstrapSqlSession(options: {
  dialect: SqlDialect
  solutionSql?: string
  extraSetupSql?: string
}): Promise<SqlRunResponse> {
  return postSql({
    mode: 'bootstrap',
    dialect: options.dialect,
    solutionSql: options.solutionSql,
    extraSetupSql: options.extraSetupSql,
    sql: 'SELECT 1',
  })
}
