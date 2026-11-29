export interface QuestionProgress {
  solved: boolean
  solvedAt?: string
  attempts: number
  lastResultMatch?: boolean
}

export type ProgressMap = Record<string, QuestionProgress>

function keyFor(email: string) {
  return `querylab_progress_${email.trim().toLowerCase()}`
}

export function loadProgress(email: string): ProgressMap {
  try {
    const raw = localStorage.getItem(keyFor(email))
    if (!raw) return {}
    return JSON.parse(raw) as ProgressMap
  } catch {
    return {}
  }
}

export function saveProgress(email: string, progress: ProgressMap) {
  localStorage.setItem(keyFor(email), JSON.stringify(progress))
}

export function recordAttempt(
  email: string,
  questionId: string,
  matched: boolean | null,
): ProgressMap {
  const progress = loadProgress(email)
  const current = progress[questionId] ?? { solved: false, attempts: 0 }
  const next: QuestionProgress = {
    ...current,
    attempts: current.attempts + 1,
    lastResultMatch: matched ?? undefined,
  }
  if (matched) {
    next.solved = true
    next.solvedAt = new Date().toISOString()
  }
  progress[questionId] = next
  saveProgress(email, progress)
  return progress
}

export function markSolved(email: string, questionId: string): ProgressMap {
  const progress = loadProgress(email)
  progress[questionId] = {
    solved: true,
    solvedAt: new Date().toISOString(),
    attempts: (progress[questionId]?.attempts ?? 0) + 1,
    lastResultMatch: progress[questionId]?.lastResultMatch,
  }
  saveProgress(email, progress)
  return progress
}

export function markUnsolved(email: string, questionId: string): ProgressMap {
  const progress = loadProgress(email)
  const current = progress[questionId]
  progress[questionId] = {
    solved: false,
    attempts: current?.attempts ?? 0,
    lastResultMatch: current?.lastResultMatch,
  }
  saveProgress(email, progress)
  return progress
}

export function summarizeProgress(progress: ProgressMap, totalQuestions: number) {
  const solved = Object.values(progress).filter((p) => p.solved).length
  return {
    solved,
    total: totalQuestions,
    percent: totalQuestions ? Math.round((solved / totalQuestions) * 100) : 0,
  }
}
