import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

function loadEnvFile(filePath: string) {
  if (!existsSync(filePath)) return
  for (const rawLine of readFileSync(filePath, 'utf8').split('\n')) {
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

async function main() {
  loadEnvFile(resolve(process.cwd(), '.env.local'))
  const { runIsolatedQuery } = await import('../api/_lib/db.ts')
  const r = await runIsolatedQuery('SELECT 1', 'bootstrap', { includeTables: true })
  const summary = (r.tables || []).map((t) => `${t.name}(${t.rows.length})`).join(', ')
  console.log('OK tables:', summary || '(none)')
}

main().catch((err) => {
  console.error('FAIL', err instanceof Error ? err.message : err)
  process.exit(1)
})
