import type { BankQuestion } from '../types'

const CUSTOM_KEY = 'querylab_custom_questions'

export function loadCustomQuestions(): BankQuestion[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY)
    if (!raw) return []
    return JSON.parse(raw) as BankQuestion[]
  } catch {
    return []
  }
}

export function saveCustomQuestions(questions: BankQuestion[]) {
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(questions))
}

export function addCustomQuestion(question: BankQuestion): BankQuestion[] {
  const all = loadCustomQuestions()
  if (all.some((q) => q.id === question.id)) {
    throw new Error('A question with this id already exists')
  }
  const next = [...all, question]
  saveCustomQuestions(next)
  return next
}

export function deleteCustomQuestion(id: string): BankQuestion[] {
  const next = loadCustomQuestions().filter((q) => q.id !== id)
  saveCustomQuestions(next)
  return next
}
