import type { BankQuestion } from '../types'

export interface ImportIssue {
  row: number
  field?: string
  message: string
}

export interface ImportResult {
  questions: BankQuestion[]
  issues: ImportIssue[]
}

const DIFFICULTIES = new Set(['Beginner', 'Intermediate', 'Advanced'])

const REQUIRED = [
  'title',
  'prompt',
  'solutionSql',
  'difficulty',
] as const

function splitTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map(String).map((t) => t.trim()).filter(Boolean)
  }
  if (typeof raw !== 'string' || !raw.trim()) return ['custom']
  return raw
    .split(/[;,|]/)
    .map((t) => t.trim())
    .filter(Boolean)
}

function normalizeKey(key: string): string {
  const k = key.trim().replace(/^\uFEFF/, '')
  const map: Record<string, string> = {
    id: 'id',
    number: 'number',
    title: 'title',
    prompt: 'prompt',
    explanation: 'explanation',
    solutionsql: 'solutionSql',
    solution_sql: 'solutionSql',
    'solution sql': 'solutionSql',
    startersql: 'starterSql',
    starter_sql: 'starterSql',
    'starter sql': 'starterSql',
    difficulty: 'difficulty',
    topic: 'topic',
    tags: 'tags',
    inputnote: 'inputNote',
    input_note: 'inputNote',
    'input note': 'inputNote',
    expectedoutputnote: 'expectedOutputNote',
    expected_output_note: 'expectedOutputNote',
    'expected output note': 'expectedOutputNote',
  }
  return map[k.toLowerCase()] ?? k
}

function coerceRow(raw: Record<string, unknown>, index: number, issues: ImportIssue[]): BankQuestion | null {
  const row: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw)) {
    row[normalizeKey(key)] = value
  }

  for (const field of REQUIRED) {
    const value = row[field]
    if (value === undefined || value === null || String(value).trim() === '') {
      issues.push({ row: index, field, message: `Missing required field "${field}"` })
      return null
    }
  }

  const difficulty = String(row.difficulty).trim()
  if (!DIFFICULTIES.has(difficulty)) {
    issues.push({
      row: index,
      field: 'difficulty',
      message: `difficulty must be Beginner, Intermediate, or Advanced (got "${difficulty}")`,
    })
    return null
  }

  const numberRaw = row.number
  const number =
    numberRaw === undefined || numberRaw === null || String(numberRaw).trim() === ''
      ? 200 + index
      : Number(numberRaw)
  if (!Number.isFinite(number) || number <= 0) {
    issues.push({ row: index, field: 'number', message: 'number must be a positive integer' })
    return null
  }

  const title = String(row.title).trim()
  const idRaw = row.id !== undefined && String(row.id).trim() ? String(row.id).trim() : `custom-${number}`
  const id = idRaw.replace(/\s+/g, '-').toLowerCase()

  return {
    id,
    number,
    title,
    prompt: String(row.prompt).trim() || title,
    explanation: String(row.explanation ?? '').trim(),
    solutionSql: String(row.solutionSql).trim(),
    starterSql: String(row.starterSql ?? '-- Write your SQL solution here\n').trim() || '-- Write your SQL solution here\n',
    difficulty: difficulty as BankQuestion['difficulty'],
    topic: String(row.topic ?? 'Custom').trim() || 'Custom',
    tags: splitTags(row.tags),
    inputNote: String(row.inputNote ?? 'Use the shared practice tables.').trim(),
    expectedOutputNote: String(
      row.expectedOutputNote ?? 'Match the expected business logic for this question.',
    ).trim(),
    custom: true,
  }
}

/** Minimal CSV parser that supports quoted fields and newlines inside quotes. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let field = ''
  let row: string[] = []
  let inQuotes = false

  const pushField = () => {
    row.push(field)
    field = ''
  }
  const pushRow = () => {
    // skip empty trailing lines
    if (row.length === 1 && row[0] === '' && rows.length > 0) {
      row = []
      return
    }
    rows.push(row)
    row = []
  }

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
      continue
    }
    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      pushField()
    } else if (ch === '\n') {
      pushField()
      pushRow()
    } else if (ch === '\r') {
      // ignore; handle \r\n via \n
    } else {
      field += ch
    }
  }
  if (field.length || row.length) {
    pushField()
    pushRow()
  }

  if (rows.length === 0) return []
  const headers = rows[0].map((h) => h.trim())
  return rows.slice(1).map((cols) => {
    const obj: Record<string, string> = {}
    headers.forEach((h, i) => {
      obj[h] = cols[i] ?? ''
    })
    return obj
  })
}

export function parseQuestionsJson(text: string): ImportResult {
  const issues: ImportIssue[] = []
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { questions: [], issues: [{ row: 0, message: 'Invalid JSON' }] }
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { questions?: unknown }).questions)
      ? ((parsed as { questions: unknown[] }).questions)
      : null

  if (!list) {
    return {
      questions: [],
      issues: [{ row: 0, message: 'JSON must be an array of questions, or { "questions": [...] }' }],
    }
  }

  const questions: BankQuestion[] = []
  const seen = new Set<string>()
  list.forEach((item, i) => {
    if (!item || typeof item !== 'object') {
      issues.push({ row: i + 1, message: 'Row is not an object' })
      return
    }
    const q = coerceRow(item as Record<string, unknown>, i + 1, issues)
    if (!q) return
    if (seen.has(q.id)) {
      issues.push({ row: i + 1, field: 'id', message: `Duplicate id "${q.id}" in file` })
      return
    }
    seen.add(q.id)
    questions.push(q)
  })

  return { questions, issues }
}

export function parseQuestionsCsv(text: string): ImportResult {
  const issues: ImportIssue[] = []
  let rows: Record<string, string>[]
  try {
    rows = parseCsv(text)
  } catch (err) {
    return {
      questions: [],
      issues: [{ row: 0, message: err instanceof Error ? err.message : 'Failed to parse CSV' }],
    }
  }

  if (rows.length === 0) {
    return { questions: [], issues: [{ row: 0, message: 'CSV has no data rows' }] }
  }

  const questions: BankQuestion[] = []
  const seen = new Set<string>()
  rows.forEach((row, i) => {
    const q = coerceRow(row, i + 2, issues) // +2: header is line 1
    if (!q) return
    if (seen.has(q.id)) {
      issues.push({ row: i + 2, field: 'id', message: `Duplicate id "${q.id}" in file` })
      return
    }
    seen.add(q.id)
    questions.push(q)
  })

  return { questions, issues }
}

export function detectAndParseQuestions(filename: string, text: string): ImportResult {
  const lower = filename.toLowerCase()
  if (lower.endsWith('.json')) return parseQuestionsJson(text)
  if (lower.endsWith('.csv')) return parseQuestionsCsv(text)
  const trimmed = text.trim()
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) return parseQuestionsJson(text)
  return parseQuestionsCsv(text)
}

export const SAMPLE_JSON = `[
  {
    "id": "custom-201",
    "number": 201,
    "title": "Top 3 departments by headcount",
    "prompt": "Return the three departments with the most employees.",
    "explanation": "Group employees by department, count, order descending, limit 3.",
    "solutionSql": "SELECT dept_id, COUNT(*) AS emp_count\\nFROM employees\\nGROUP BY dept_id\\nORDER BY emp_count DESC\\nLIMIT 3;",
    "starterSql": "-- Write your SQL solution here\\n",
    "difficulty": "Beginner",
    "topic": "Aggregation",
    "tags": ["aggregation", "limit"],
    "inputNote": "Use the shared practice tables.",
    "expectedOutputNote": "Match the reference solution result."
  }
]
`

export const SAMPLE_CSV = `id,number,title,prompt,explanation,solutionSql,starterSql,difficulty,topic,tags,inputNote,expectedOutputNote
custom-201,201,Top 3 departments by headcount,Return the three departments with the most employees.,Group employees by department count order limit.,"SELECT dept_id, COUNT(*) AS emp_count
FROM employees
GROUP BY dept_id
ORDER BY emp_count DESC
LIMIT 3;","-- Write your SQL solution here
",Beginner,Aggregation,"aggregation;limit",Use the shared practice tables.,Match the reference solution result.
`

export function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
