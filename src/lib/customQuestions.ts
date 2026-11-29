import type { BankQuestion } from '../types'
import { getSupabase, isSupabaseConfigured } from './supabaseClient'

const CUSTOM_KEY = 'querylab_custom_questions'

function loadLocal(): BankQuestion[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY)
    if (!raw) return []
    return JSON.parse(raw) as BankQuestion[]
  } catch {
    return []
  }
}

function saveLocal(questions: BankQuestion[]) {
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(questions))
}

function rowToQuestion(row: Record<string, unknown>): BankQuestion {
  return {
    id: String(row.id),
    number: Number(row.number),
    title: String(row.title),
    prompt: String(row.prompt),
    explanation: String(row.explanation ?? ''),
    solutionSql: String(row.solution_sql),
    starterSql: String(row.starter_sql ?? '-- Write your SQL solution here\n'),
    difficulty: row.difficulty as BankQuestion['difficulty'],
    topic: String(row.topic ?? 'Custom'),
    tags: (row.tags as string[]) ?? [],
    inputNote: String(row.input_note ?? ''),
    expectedOutputNote: String(row.expected_output_note ?? ''),
    relatedTables: Array.isArray(row.related_tables)
      ? (row.related_tables as string[])
      : undefined,
    custom: true,
  }
}

function questionToRow(question: BankQuestion, userId?: string | null) {
  return {
    id: question.id,
    number: question.number,
    title: question.title,
    prompt: question.prompt,
    explanation: question.explanation,
    solution_sql: question.solutionSql,
    starter_sql: question.starterSql,
    difficulty: question.difficulty,
    topic: question.topic,
    tags: question.tags,
    input_note: question.inputNote,
    expected_output_note: question.expectedOutputNote,
    related_tables: question.relatedTables ?? [],
    created_by: userId ?? null,
  }
}

export async function loadCustomQuestions(): Promise<BankQuestion[]> {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabase().from('custom_questions').select('*').order('number')
    if (error) {
      console.warn(error)
      return loadLocal()
    }
    return (data ?? []).map((row) => rowToQuestion(row as Record<string, unknown>))
  }
  return loadLocal()
}

export async function addCustomQuestion(
  question: BankQuestion,
  userId?: string,
): Promise<BankQuestion[]> {
  if (isSupabaseConfigured()) {
    const { error } = await getSupabase()
      .from('custom_questions')
      .upsert(questionToRow(question, userId), { onConflict: 'id' })
    if (error) throw new Error(error.message)
    return loadCustomQuestions()
  }

  const all = loadLocal()
  if (all.some((q) => q.id === question.id)) {
    throw new Error('A question with this id already exists')
  }
  const next = [...all, question]
  saveLocal(next)
  return next
}

export async function updateCustomQuestion(
  question: BankQuestion,
  userId?: string,
): Promise<BankQuestion[]> {
  if (isSupabaseConfigured()) {
    const { error } = await getSupabase()
      .from('custom_questions')
      .update(questionToRow(question, userId))
      .eq('id', question.id)
    if (error) throw new Error(error.message)
    return loadCustomQuestions()
  }

  const all = loadLocal()
  const idx = all.findIndex((q) => q.id === question.id)
  if (idx === -1) throw new Error('Question not found')
  all[idx] = { ...question, custom: true }
  saveLocal(all)
  return all
}

export async function deleteCustomQuestion(id: string): Promise<BankQuestion[]> {
  if (isSupabaseConfigured()) {
    const { error } = await getSupabase().from('custom_questions').delete().eq('id', id)
    if (error) throw new Error(error.message)
    return loadCustomQuestions()
  }
  const next = loadLocal().filter((q) => q.id !== id)
  saveLocal(next)
  return next
}

export interface BulkUpsertSummary {
  inserted: number
  updated: number
  failed: number
  errors: string[]
  questions: BankQuestion[]
}

export async function bulkUpsertCustomQuestions(
  questions: BankQuestion[],
  userId?: string,
): Promise<BulkUpsertSummary> {
  const errors: string[] = []
  let inserted = 0
  let updated = 0
  const failed = 0

  if (isSupabaseConfigured()) {
    const existing = new Set((await loadCustomQuestions()).map((q) => q.id))
    const rows = questions.map((q) => questionToRow(q, userId))
    const { error } = await getSupabase().from('custom_questions').upsert(rows, { onConflict: 'id' })
    if (error) throw new Error(error.message)
    for (const q of questions) {
      if (existing.has(q.id)) updated++
      else inserted++
    }
    return {
      inserted,
      updated,
      failed,
      errors,
      questions: await loadCustomQuestions(),
    }
  }

  const map = new Map(loadLocal().map((q) => [q.id, q]))
  for (const q of questions) {
    if (map.has(q.id)) updated++
    else inserted++
    map.set(q.id, { ...q, custom: true })
  }
  const next = [...map.values()].sort((a, b) => a.number - b.number)
  saveLocal(next)
  return { inserted, updated, failed, errors, questions: next }
}

export function summarizeQuestions(questions: BankQuestion[]) {
  const byDifficulty: Record<string, number> = {
    Beginner: 0,
    Intermediate: 0,
    Advanced: 0,
  }
  const byTopic = new Map<string, number>()
  for (const q of questions) {
    byDifficulty[q.difficulty] = (byDifficulty[q.difficulty] ?? 0) + 1
    byTopic.set(q.topic, (byTopic.get(q.topic) ?? 0) + 1)
  }
  const topics = [...byTopic.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
  return { byDifficulty, topics, total: questions.length }
}

export type QuestionStoreMode = 'cloud' | 'local'

export function resolveStoreMode(): QuestionStoreMode {
  return isSupabaseConfigured() ? 'cloud' : 'local'
}
