const BLOCKED =
  /\b(drop\s+database|drop\s+schema|create\s+role|alter\s+role|grant\s+|revoke\s+|copy\s+|lo_import|lo_export|pg_read_file|pg_write_file|set\s+role|create\s+extension|alter\s+system|dblink|file_fdw)\b/i

export function assertSafeSql(sql: string, mode: 'challenge' | 'sandbox'): void {
  const trimmed = sql.trim()
  if (!trimmed) throw new Error('Empty SQL')
  if (BLOCKED.test(trimmed)) {
    throw new Error('That statement is not allowed in the practice sandbox.')
  }
  if (mode === 'challenge') {
    const first = trimmed.replace(/^\/\*[\s\S]*?\*\//, '').replace(/^--.*$/m, '').trim()
    const word = first.split(/\s+/)[0]?.toUpperCase() ?? ''
    if (word !== 'SELECT' && word !== 'WITH') {
      throw new Error('Challenge mode only allows SELECT / WITH queries.')
    }
  }
}
