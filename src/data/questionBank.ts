import type { BankQuestion } from '../types'

/**
 * Question catalog comes from Supabase `custom_questions` (or localStorage
 * fallback). There is no bundled bank in the client bundle anymore.
 * Re-seed from `supabase/seed_questions.json` if the table is empty.
 */
export type { BankQuestion }

export function getQuestionById(
  id: string,
  catalog: BankQuestion[] = [],
): BankQuestion | undefined {
  return catalog.find((q) => q.id === id)
}

/** Sort / dedupe the DB-backed catalog. */
export function mergeQuestions(catalog: BankQuestion[]): BankQuestion[] {
  const map = new Map<string, BankQuestion>()
  for (const q of catalog) map.set(q.id, q)
  return [...map.values()].sort((a, b) => a.number - b.number)
}
