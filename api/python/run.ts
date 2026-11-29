import type { VercelRequest, VercelResponse } from '@vercel/node'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

type Body = {
  code?: string
  language?: 'pandas' | 'pyspark'
  tables?: Record<string, { columns: string[]; rows: unknown[][] }>
}

function runnerPath(): string {
  // Prefer repo-relative path (vercel + local)
  const candidates = [
    path.join(process.cwd(), 'api/_lib/df_runner.py'),
    path.join(path.dirname(fileURLToPath(import.meta.url)), '../_lib/df_runner.py'),
  ]
  for (const c of candidates) {
    if (fs.existsSync(c)) return c
  }
  return candidates[0]
}

function pythonBin(): string {
  return process.env.PYTHON_PATH?.trim() || 'python3'
}

async function verifyAuth(req: VercelRequest): Promise<{ ok: boolean; error?: string }> {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
  const publicKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY
  if (!url || !publicKey) return { ok: true }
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

function runDfRunner(payload: Body): Promise<{
  result?: { columns: string[]; rows: unknown[][] }
  error?: string
  code?: string
  engine?: string
  traceback?: string
}> {
  return new Promise((resolve) => {
    const script = runnerPath()
    if (!fs.existsSync(script)) {
      resolve({ error: 'Python runner missing on server', code: 'NO_RUNNER' })
      return
    }

    const child = spawn(pythonBin(), [script], {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, PYTHONUNBUFFERED: '1' },
    })

    let stdout = ''
    let stderr = ''
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      resolve({ error: 'Python execution timed out (8s)', code: 'TIMEOUT' })
    }, 8000)

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8')
    })
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8')
    })
    child.on('error', (err) => {
      clearTimeout(timer)
      resolve({
        error: `Cannot start Python (${err.message}). Install Python 3 + pandas, or use the in-browser fallback.`,
        code: 'NO_PYTHON',
      })
    })
    child.on('close', () => {
      clearTimeout(timer)
      const text = stdout.trim() || stderr.trim()
      if (!text) {
        resolve({
          error: stderr || 'Empty response from Python runner',
          code: 'NO_PYTHON',
        })
        return
      }
      try {
        resolve(JSON.parse(text) as {
          result?: { columns: string[]; rows: unknown[][] }
          error?: string
          code?: string
          engine?: string
          traceback?: string
        })
      } catch {
        resolve({
          error: text.slice(0, 500) || 'Failed to parse Python runner output',
          code: 'PARSE',
        })
      }
    })

    child.stdin.write(JSON.stringify(payload))
    child.stdin.end()
  })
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

  const auth = await verifyAuth(req)
  if (!auth.ok) return res.status(401).json({ error: auth.error || 'Unauthorized' })

  try {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as Body
    if (!body.code?.trim()) {
      return res.status(400).json({ error: 'code is required' })
    }
    const language = body.language === 'pyspark' ? 'pyspark' : 'pandas'
    const out = await runDfRunner({
      code: body.code,
      language,
      tables: body.tables || {},
    })

    if (out.code === 'NO_PYTHON' || out.code === 'NO_RUNNER' || out.code === 'NO_PANDAS') {
      return res.status(503).json(out)
    }
    if (out.error && !out.result) {
      return res.status(400).json(out)
    }
    return res.status(200).json(out)
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Python API failed',
    })
  }
}
