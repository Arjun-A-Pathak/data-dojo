import { getSupabase, isSupabaseConfigured } from './supabaseClient'

export interface QuestionProgress {
  solved: boolean
  solvedAt?: string
  attempts: number
  lastResultMatch?: boolean
}

export type ProgressMap = Record<string, QuestionProgress>

function localKey(userId: string) {
  return `datadojo_progress_${userId}`
}

function loadLocal(userId: string): ProgressMap {
  try {
    const raw = localStorage.getItem(localKey(userId))
    if (!raw) {
      // Legacy email-keyed progress
      return {}
    }
    return JSON.parse(raw) as ProgressMap
  } catch {
    return {}
  }
}

function saveLocal(userId: string, progress: ProgressMap) {
  localStorage.setItem(localKey(userId), JSON.stringify(progress))
}

export async function loadProgress(userId: string, email?: string): Promise<ProgressMap> {
  if (isSupabaseConfigured() && !userId.startsWith('guest-')) {
    const sb = getSupabase()
    const { data, error } = await sb.from('progress').select('*').eq('user_id', userId)
    if (error) {
      console.warn(error)
      return loadLocal(userId)
    }
    const map: ProgressMap = {}
    for (const row of data ?? []) {
      map[row.question_id as string] = {
        solved: Boolean(row.solved),
        solvedAt: row.solved_at ?? undefined,
        attempts: Number(row.attempts ?? 0),
        lastResultMatch:
          row.last_result_match === null || row.last_result_match === undefined
            ? undefined
            : Boolean(row.last_result_match),
      }
    }
    return map
  }

  const local = loadLocal(userId)
  if (Object.keys(local).length || !email) return local
  // Migrate legacy email-keyed blob if present
  try {
    const legacy = localStorage.getItem(`querylab_progress_${email.trim().toLowerCase()}`)
    if (legacy) {
      const parsed = JSON.parse(legacy) as ProgressMap
      saveLocal(userId, parsed)
      return parsed
    }
  } catch {
    /* ignore */
  }
  return local
}

export async function recordAttempt(
  userId: string,
  questionId: string,
  matched: boolean | null,
): Promise<ProgressMap> {
  const progress = await loadProgress(userId)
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

  if (isSupabaseConfigured() && !userId.startsWith('guest-')) {
    const sb = getSupabase()
    await sb.from('progress').upsert({
      user_id: userId,
      question_id: questionId,
      solved: next.solved,
      solved_at: next.solvedAt ?? null,
      attempts: next.attempts,
      last_result_match: next.lastResultMatch ?? null,
      updated_at: new Date().toISOString(),
    })
  } else {
    saveLocal(userId, progress)
  }
  return progress
}

export async function markSolved(userId: string, questionId: string): Promise<ProgressMap> {
  const progress = await loadProgress(userId)
  const next: QuestionProgress = {
    solved: true,
    solvedAt: new Date().toISOString(),
    attempts: (progress[questionId]?.attempts ?? 0) + 1,
    lastResultMatch: progress[questionId]?.lastResultMatch,
  }
  progress[questionId] = next

  if (isSupabaseConfigured() && !userId.startsWith('guest-')) {
    await getSupabase().from('progress').upsert({
      user_id: userId,
      question_id: questionId,
      solved: true,
      solved_at: next.solvedAt,
      attempts: next.attempts,
      last_result_match: next.lastResultMatch ?? null,
      updated_at: new Date().toISOString(),
    })
  } else {
    saveLocal(userId, progress)
  }
  return progress
}

export async function markUnsolved(userId: string, questionId: string): Promise<ProgressMap> {
  const progress = await loadProgress(userId)
  const current = progress[questionId]
  progress[questionId] = {
    solved: false,
    attempts: current?.attempts ?? 0,
    lastResultMatch: current?.lastResultMatch,
  }

  if (isSupabaseConfigured() && !userId.startsWith('guest-')) {
    await getSupabase().from('progress').upsert({
      user_id: userId,
      question_id: questionId,
      solved: false,
      solved_at: null,
      attempts: progress[questionId].attempts,
      last_result_match: progress[questionId].lastResultMatch ?? null,
      updated_at: new Date().toISOString(),
    })
  } else {
    saveLocal(userId, progress)
  }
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
