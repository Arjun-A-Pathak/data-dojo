import type { CellValue } from '../types'
import { parseCsv } from './questionImport'
import { getSupabase, isSupabaseConfigured } from './supabaseClient'

export interface QuestionDataset {
  id: string
  questionId: string
  tableName: string
  columns: string[]
  rows: CellValue[][]
  createdAt?: string
}

const LOCAL_KEY = 'datadojo_question_datasets'

function loadLocalAll(): QuestionDataset[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    return raw ? (JSON.parse(raw) as QuestionDataset[]) : []
  } catch {
    return []
  }
}

function saveLocalAll(datasets: QuestionDataset[]) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(datasets))
}

function rowToDataset(row: Record<string, unknown>): QuestionDataset {
  return {
    id: String(row.id),
    questionId: String(row.question_id),
    tableName: String(row.table_name),
    columns: (row.columns as string[]) ?? [],
    rows: (row.rows as CellValue[][]) ?? [],
    createdAt: row.created_at ? String(row.created_at) : undefined,
  }
}

export function sanitizeTableName(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (!cleaned) return 'dataset'
  if (/^[0-9]/.test(cleaned)) return `t_${cleaned}`
  return cleaned.slice(0, 63)
}

export function isValidTableName(name: string): boolean {
  return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)
}

type InferredType = 'INTEGER' | 'REAL' | 'TEXT'

function inferColumnType(values: string[]): InferredType {
  let sawReal = false
  let sawInt = false
  for (const raw of values) {
    const v = raw.trim()
    if (v === '' || v.toLowerCase() === 'null') continue
    if (/^[+-]?\d+$/.test(v)) {
      sawInt = true
      continue
    }
    if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(v)) {
      sawReal = true
      continue
    }
    return 'TEXT'
  }
  if (sawReal) return 'REAL'
  if (sawInt) return 'INTEGER'
  return 'TEXT'
}

function coerceCell(raw: string, type: InferredType): CellValue {
  const v = raw.trim()
  if (v === '' || v.toLowerCase() === 'null') return null
  if (type === 'INTEGER') {
    const n = Number(v)
    return Number.isFinite(n) ? Math.trunc(n) : v
  }
  if (type === 'REAL') {
    const n = Number(v)
    return Number.isFinite(n) ? n : v
  }
  return v
}

export interface CsvTablePreview {
  tableName: string
  columns: string[]
  rows: CellValue[][]
  types: InferredType[]
  issues: string[]
}

/** Parse a data CSV into a typed table preview (not a question bank import). */
export function parseDataCsv(text: string, suggestedTableName: string): CsvTablePreview {
  const issues: string[] = []
  const objects = parseCsv(text)
  if (objects.length === 0) {
    return {
      tableName: sanitizeTableName(suggestedTableName),
      columns: [],
      rows: [],
      types: [],
      issues: ['CSV has no data rows (need a header + at least one row).'],
    }
  }

  const columns = Object.keys(objects[0]).map((c) => c.trim()).filter(Boolean)
  if (columns.length === 0) {
    return {
      tableName: sanitizeTableName(suggestedTableName),
      columns: [],
      rows: [],
      types: [],
      issues: ['CSV header row is empty.'],
    }
  }

  const stringRows = objects.map((obj) => columns.map((c) => String(obj[c] ?? '')))
  const types = columns.map((_, colIdx) =>
    inferColumnType(stringRows.map((r) => r[colIdx] ?? '')),
  )
  const rows = stringRows.map((r) => r.map((cell, i) => coerceCell(cell, types[i])))
  const tableName = sanitizeTableName(suggestedTableName)
  if (!isValidTableName(tableName)) {
    issues.push(`Invalid table name "${tableName}"`)
  }

  return { tableName, columns, rows, types, issues }
}

function sqlLiteral(value: CellValue): string {
  if (value === null) return 'NULL'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL'
  if (typeof value === 'boolean') return value ? '1' : '0'
  return `'${String(value).replace(/'/g, "''")}'`
}

/** Build SQLite/Postgres-friendly DDL + inserts for uploaded datasets. */
export function datasetsToSql(datasets: QuestionDataset[]): string {
  if (!datasets.length) return ''
  const parts: string[] = []
  for (const ds of datasets) {
    if (!isValidTableName(ds.tableName) || !ds.columns.length) continue
    const types = ds.columns.map((_, colIdx) =>
      inferColumnType(ds.rows.map((r) => String(r[colIdx] ?? ''))),
    )
    const colDefs = ds.columns
      .map((c, i) => `"${c.replace(/"/g, '""')}" ${types[i]}`)
      .join(', ')
    parts.push(`DROP TABLE IF EXISTS "${ds.tableName}";`)
    parts.push(`CREATE TABLE "${ds.tableName}" (${colDefs});`)
    for (const row of ds.rows) {
      const values = ds.columns.map((_, i) => sqlLiteral(row[i] ?? null)).join(', ')
      parts.push(`INSERT INTO "${ds.tableName}" VALUES (${values});`)
    }
  }
  return parts.join('\n')
}

export async function listDatasetsForQuestion(questionId: string): Promise<QuestionDataset[]> {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabase()
      .from('question_datasets')
      .select('*')
      .eq('question_id', questionId)
      .order('table_name')
    if (error) {
      console.warn(error)
      return loadLocalAll().filter((d) => d.questionId === questionId)
    }
    return (data ?? []).map((row) => rowToDataset(row as Record<string, unknown>))
  }
  return loadLocalAll().filter((d) => d.questionId === questionId)
}

export async function listAllDatasets(): Promise<QuestionDataset[]> {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabase()
      .from('question_datasets')
      .select('*')
      .order('question_id')
      .order('table_name')
    if (error) {
      console.warn(error)
      return loadLocalAll()
    }
    return (data ?? []).map((row) => rowToDataset(row as Record<string, unknown>))
  }
  return loadLocalAll()
}

export async function upsertDataset(
  input: {
    questionId: string
    tableName: string
    columns: string[]
    rows: CellValue[][]
  },
  userId?: string,
): Promise<QuestionDataset[]> {
  const tableName = sanitizeTableName(input.tableName)
  if (!isValidTableName(tableName)) {
    throw new Error('Table name must start with a letter/underscore and use only letters, numbers, underscore')
  }
  if (!input.columns.length) throw new Error('Dataset needs at least one column')

  if (isSupabaseConfigured()) {
    const { error } = await getSupabase().from('question_datasets').upsert(
      {
        question_id: input.questionId,
        table_name: tableName,
        columns: input.columns,
        rows: input.rows,
        created_by: userId ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'question_id,table_name' },
    )
    if (error) throw new Error(error.message)
    return listDatasetsForQuestion(input.questionId)
  }

  const all = loadLocalAll()
  const existing = all.findIndex(
    (d) => d.questionId === input.questionId && d.tableName === tableName,
  )
  const next: QuestionDataset = {
    id: existing >= 0 ? all[existing].id : crypto.randomUUID(),
    questionId: input.questionId,
    tableName,
    columns: input.columns,
    rows: input.rows,
    createdAt: new Date().toISOString(),
  }
  if (existing >= 0) all[existing] = next
  else all.push(next)
  saveLocalAll(all)
  return all.filter((d) => d.questionId === input.questionId)
}

export async function deleteDataset(id: string, questionId: string): Promise<QuestionDataset[]> {
  if (isSupabaseConfigured()) {
    const { error } = await getSupabase().from('question_datasets').delete().eq('id', id)
    if (error) throw new Error(error.message)
    return listDatasetsForQuestion(questionId)
  }
  const all = loadLocalAll().filter((d) => d.id !== id)
  saveLocalAll(all)
  return all.filter((d) => d.questionId === questionId)
}

/** Copy an existing uploaded table onto another question (reuse without a new CSV). */
export async function assignDatasetToQuestion(
  source: QuestionDataset,
  targetQuestionId: string,
  userId?: string,
  asTableName?: string,
): Promise<QuestionDataset[]> {
  return upsertDataset(
    {
      questionId: targetQuestionId,
      tableName: asTableName || source.tableName,
      columns: source.columns,
      rows: source.rows,
    },
    userId,
  )
}

export interface ReusableDatasetOption {
  key: string
  source: QuestionDataset
  label: string
}

/** Deduped catalog of uploaded tables that can be assigned to other questions. */
export function catalogReusableDatasets(
  all: QuestionDataset[],
  excludeQuestionId?: string,
): ReusableDatasetOption[] {
  const seen = new Set<string>()
  const options: ReusableDatasetOption[] = []
  for (const ds of all) {
    if (excludeQuestionId && ds.questionId === excludeQuestionId) continue
    const fingerprint = `${ds.tableName}::${ds.columns.join(',')}::${ds.rows.length}`
    if (seen.has(fingerprint)) continue
    seen.add(fingerprint)
    options.push({
      key: ds.id,
      source: ds,
      label: `${ds.tableName} (${ds.columns.length} cols, ${ds.rows.length} rows) · from ${ds.questionId}`,
    })
  }
  return options.sort((a, b) => a.source.tableName.localeCompare(b.source.tableName))
}

export const SAMPLE_DATA_CSV = `emp_id,name,salary,dept_id
1,Ada,120000,10
2,Grace,110000,10
3,Alan,95000,20
4,Katherine,130000,20
`
