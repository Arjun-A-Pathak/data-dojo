import type { QueryResult, TableSnapshot } from '../types'
import { getSupabase, isSupabaseConfigured } from './supabaseClient'

export interface PythonRunResponse {
  result?: QueryResult
  error?: string
  code?: string
  engine?: string
  traceback?: string
}

async function authHeader(): Promise<Record<string, string>> {
  if (!isSupabaseConfigured()) return {}
  const { data } = await getSupabase().auth.getSession()
  const token = data.session?.access_token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function tablesMap(tables: TableSnapshot[]) {
  return Object.fromEntries(
    tables.map((t) => [t.name, { columns: t.columns, rows: t.rows }]),
  )
}

/** Run pandas / SparkDF practice code on the backend (real CPython + pandas). */
export async function runPythonOnServer(options: {
  code: string
  language: 'pandas' | 'pyspark'
  tables: TableSnapshot[]
}): Promise<PythonRunResponse> {
  const base = (import.meta.env.VITE_SQL_API_URL as string | undefined)?.replace(/\/$/, '') || ''
  const url = `${base}/api/python/run`

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await authHeader()),
      },
      body: JSON.stringify({
        code: options.code,
        language: options.language,
        tables: tablesMap(options.tables),
      }),
    })

    const text = await res.text()
    let data: PythonRunResponse
    try {
      data = JSON.parse(text) as PythonRunResponse
    } catch {
      return {
        error: 'The pandas engine is unavailable. Try SQL, or try again in a moment.',
        code: 'NO_PYTHON',
      }
    }

    if (!res.ok) {
      return {
        error: data.error || `Python API error (${res.status})`,
        code: data.code || (res.status === 503 ? 'NO_PYTHON' : undefined),
        traceback: data.traceback,
      }
    }
    return data
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Network error',
      code: 'NO_PYTHON',
    }
  }
}
