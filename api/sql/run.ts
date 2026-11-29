import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'
import { assertSafeSql } from '../_lib/guard'
import {
  classifyDbError,
  isDatabaseConfigured,
  resultsEqual,
  runIsolatedQuery,
  sqlHasOrderBy,
  type QueryResult,
} from '../_lib/db'

type Body = {
  sql?: string
  solutionSql?: string
  extraSetupSql?: string
  mode?: 'challenge' | 'sandbox' | 'bootstrap'
  dialect?: 'postgresql' | 'mysql'
}

function adaptMysqlToPostgres(sql: string): string {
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
    /GROUP_CONCAT\s*\(([^)]+)\s+SEPARATOR\s+([^)]+)\)/gi,
    'STRING_AGG($1::text, $2)',
  )
  out = out.replace(/IFNULL\s*\(/gi, 'COALESCE(')
  out = out.replace(/`([^`]+)`/g, '"$1"')
  return out
}

async function verifyAuth(req: VercelRequest): Promise<{ ok: boolean; error?: string }> {
  if (process.env.ALLOW_ANON_SQL_API === '1') {
    return { ok: true }
  }
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
  const publicKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY
  if (!url || !publicKey) {
    return { ok: true }
  }
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return { ok: false, error: 'Missing Authorization bearer token' }
  }
  const token = header.slice('Bearer '.length)
  const sb = createClient(url, publicKey)
  const { data, error } = await sb.auth.getUser(token)
  if (error || !data.user) return { ok: false, error: 'Invalid session' }
  return { ok: true }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    return res.status(204).end()
  }

  res.setHeader('Access-Control-Allow-Origin', '*')

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (!isDatabaseConfigured()) {
    return res.status(503).json({
      error: 'Postgres backend not configured',
      code: 'NO_DATABASE',
    })
  }

  const auth = await verifyAuth(req)
  if (!auth.ok) {
    return res.status(401).json({ error: auth.error || 'Unauthorized' })
  }

  try {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as Body
    const mode =
      body.mode === 'sandbox' || body.mode === 'bootstrap' ? body.mode : 'challenge'
    const extraSetupSql = body.extraSetupSql?.trim() || undefined

    // Bootstrap: seed + optional CSV overlay + return table snapshots (+ optional expected)
    if (mode === 'bootstrap') {
      let expected: QueryResult | null = null
      let solutionSql = (body.solutionSql || '').trim()
      if (solutionSql && body.dialect === 'mysql') {
        solutionSql = adaptMysqlToPostgres(solutionSql)
      }
      if (solutionSql) {
        try {
          assertSafeSql(solutionSql, 'challenge')
          const expectedRun = await runIsolatedQuery(solutionSql, 'bootstrap', {
            extraSetupSql,
            includeTables: true,
          })
          expected = expectedRun.result
          return res.status(200).json({
            result: null,
            expected,
            tables: expectedRun.tables,
            engine: 'postgresql',
          })
        } catch {
          /* fall through to tables-only bootstrap */
        }
      }

      const boot = await runIsolatedQuery('SELECT 1', 'bootstrap', {
        extraSetupSql,
        includeTables: true,
      })
      return res.status(200).json({
        result: null,
        expected: null,
        tables: boot.tables,
        engine: 'postgresql',
      })
    }

    let sql = (body.sql || '').trim()
    if (!sql) return res.status(400).json({ error: 'sql is required' })

    if (body.dialect === 'mysql') {
      sql = adaptMysqlToPostgres(sql)
    }

    assertSafeSql(sql, mode === 'sandbox' ? 'sandbox' : 'challenge')

    const { result, tables } = await runIsolatedQuery(sql, mode, {
      extraSetupSql,
      includeTables: mode === 'sandbox',
    })

    let match: boolean | null = null
    let expected: QueryResult | null = null

    if (mode === 'challenge' && body.solutionSql?.trim()) {
      let solutionSql = body.solutionSql.trim()
      if (body.dialect === 'mysql') {
        solutionSql = adaptMysqlToPostgres(solutionSql)
      }
      try {
        assertSafeSql(solutionSql, 'challenge')
        const expectedRun = await runIsolatedQuery(solutionSql, 'challenge', { extraSetupSql })
        expected = expectedRun.result
        if (result && expected) {
          const orderSensitive = sqlHasOrderBy(sql) || sqlHasOrderBy(solutionSql)
          match = resultsEqual(result, expected, orderSensitive)
        } else {
          match = false
        }
      } catch {
        match = null
      }
    }

    return res.status(200).json({
      result,
      expected,
      match,
      tables,
      engine: 'postgresql',
    })
  } catch (err) {
    const classified = classifyDbError(err)
    const status = classified.code === 'DB_AUTH' || classified.code === 'DB_NETWORK' ? 503 : 400
    return res.status(status).json({
      error: classified.message,
      code: classified.code || 'QUERY_ERROR',
    })
  }
}
