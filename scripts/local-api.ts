/**
 * Local API server for /api/sql/run (and /api/python/run).
 * Loads .env.local so DATABASE_URL is available without Vercel CLI quirks.
 *
 * Usage: npx tsx scripts/local-api.ts
 * Vite proxies /api → http://127.0.0.1:3000
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { VercelRequest, VercelResponse } from '@vercel/node'

function loadEnvFile(filePath: string) {
  if (!existsSync(filePath)) return
  const text = readFileSync(filePath, 'utf8')
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) process.env[key] = value
  }
}

loadEnvFile(resolve(process.cwd(), '.env.local'))
loadEnvFile(resolve(process.cwd(), '.env'))
// Local practice API: allow unauthenticated SQL runs (browser still sends JWT when logged in)
if (process.env.ALLOW_ANON_SQL_API === undefined) {
  process.env.ALLOW_ANON_SQL_API = '1'
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(Buffer.from(chunk))
  const raw = Buffer.concat(chunks).toString('utf8')
  if (!raw) return {}
  try {
    return JSON.parse(raw)
  } catch {
    return raw
  }
}

function wrapRes(res: ServerResponse): VercelResponse {
  const vercelRes = res as VercelResponse
  const originalEnd = res.end.bind(res)
  vercelRes.status = (code: number) => {
    res.statusCode = code
    return vercelRes
  }
  vercelRes.json = (body: unknown) => {
    if (!res.getHeader('Content-Type')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
    }
    originalEnd(JSON.stringify(body))
    return vercelRes
  }
  vercelRes.send = (body: unknown) => {
    if (typeof body === 'object' && body !== null) {
      return vercelRes.json(body)
    }
    originalEnd(body as string | Buffer)
    return vercelRes
  }
  return vercelRes
}

const PORT = Number(process.env.API_PORT || 3000)

async function main() {
  const sqlHandler = (await import('../api/sql/run.ts')).default
  const pythonHandler = (await import('../api/python/run.ts')).default

  const server = createServer(async (req, res) => {
    const url = req.url?.split('?')[0] || '/'
    try {
      const body = ['POST', 'PUT', 'PATCH'].includes(req.method || '')
        ? await readBody(req)
        : undefined
      const vercelReq = Object.assign(req, {
        query: {},
        body,
        cookies: {},
      }) as VercelRequest
      const vercelRes = wrapRes(res)

      if (url === '/api/sql/run' || url === '/api/sql/run/') {
        await sqlHandler(vercelReq, vercelRes)
        return
      }
      if (url === '/api/python/run' || url === '/api/python/run/') {
        await pythonHandler(vercelReq, vercelRes)
        return
      }
      if (url === '/health') {
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json')
        res.end(
          JSON.stringify({
            ok: true,
            database: Boolean(process.env.DATABASE_URL || process.env.SUPABASE_DB_URL),
          }),
        )
        return
      }
      res.statusCode = 404
      res.end(JSON.stringify({ error: 'Not found' }))
    } catch (err) {
      if (!res.headersSent) {
        res.statusCode = 500
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Server error' }))
      }
    }
  })

  server.listen(PORT, '127.0.0.1', () => {
    const hasDb = Boolean(process.env.DATABASE_URL || process.env.SUPABASE_DB_URL)
    console.log(`Local API http://127.0.0.1:${PORT}  DATABASE_URL=${hasDb ? 'set' : 'MISSING'}`)
  })
}

void main()
