import type { BankQuestion } from '../types'
import { bankQuestions as base } from './questionBankData'

export const bankQuestions: BankQuestion[] = base.map((q) => ({
  ...q,
  custom: false,
}))

export function getQuestionById(
  id: string,
  extras: BankQuestion[] = [],
): BankQuestion | undefined {
  return extras.find((q) => q.id === id) ?? bankQuestions.find((q) => q.id === id)
}

export function mergeQuestions(custom: BankQuestion[]): BankQuestion[] {
  const map = new Map<string, BankQuestion>()
  for (const q of bankQuestions) map.set(q.id, q)
  for (const q of custom) map.set(q.id, { ...q, custom: true })
  return [...map.values()].sort((a, b) => a.number - b.number)
}
