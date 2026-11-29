import type { BankQuestion } from '../types'
import type { ProgressMap } from './progress'
import { getSupabase } from './supabaseClient'

const MIGRATED_KEY = 'datadojo_migrated_to_cloud'

export function hasLocalDataToMigrate(email: string): boolean {
  if (localStorage.getItem(MIGRATED_KEY)) return false
  const progress = localStorage.getItem(`querylab_progress_${email.trim().toLowerCase()}`)
  const custom = localStorage.getItem('querylab_custom_questions')
  const premium = localStorage.getItem('datadojo_premium_emails')
  return Boolean(progress || custom || premium)
}

/** One-time push of legacy localStorage progress/premium/custom questions into Supabase. */
export async function migrateLocalDataToCloud(userId: string, email: string): Promise<void> {
  if (localStorage.getItem(MIGRATED_KEY)) return

  const sb = getSupabase()
  const normalized = email.trim().toLowerCase()

  try {
    const progressRaw = localStorage.getItem(`querylab_progress_${normalized}`)
    if (progressRaw) {
      const progress = JSON.parse(progressRaw) as ProgressMap
      const rows = Object.entries(progress).map(([question_id, p]) => ({
        user_id: userId,
        question_id,
        solved: p.solved,
        solved_at: p.solvedAt ?? null,
        attempts: p.attempts,
        last_result_match: p.lastResultMatch ?? null,
      }))
      if (rows.length) {
        await sb.from('progress').upsert(rows, { onConflict: 'user_id,question_id' })
      }
    }

    const premiumRaw = localStorage.getItem('datadojo_premium_emails')
    if (premiumRaw) {
      const emails = JSON.parse(premiumRaw) as string[]
      if (emails.some((e) => e.toLowerCase() === normalized)) {
        await sb.from('profiles').update({ is_premium: true }).eq('id', userId)
      }
    }

    const customRaw = localStorage.getItem('querylab_custom_questions')
    if (customRaw) {
      const questions = JSON.parse(customRaw) as BankQuestion[]
      for (const q of questions) {
        await sb.from('custom_questions').upsert({
          id: q.id,
          number: q.number,
          title: q.title,
          prompt: q.prompt,
          explanation: q.explanation,
          solution_sql: q.solutionSql,
          starter_sql: q.starterSql,
          difficulty: q.difficulty,
          topic: q.topic,
          tags: q.tags,
          input_note: q.inputNote,
          expected_output_note: q.expectedOutputNote,
          created_by: userId,
        })
      }
    }

    localStorage.setItem(MIGRATED_KEY, new Date().toISOString())
  } catch (err) {
    console.warn('Local → cloud migrate failed', err)
  }
}
