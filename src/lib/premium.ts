import type { TrackLevel } from '../data/curriculum'
import { getSupabase, isSupabaseConfigured } from './supabaseClient'

const PREMIUM_KEY = 'datadojo_premium_emails'
const LOCAL_PREMIUM_IDS = 'datadojo_premium_user_ids'

/** Basic track is free; Intermediate + Advanced need Premium. */
export function isLessonPremium(level: TrackLevel): boolean {
  return level !== 'basic'
}

function readLocalPremiumIds(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_PREMIUM_IDS)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

export async function hasPremium(userId: string, email?: string): Promise<boolean> {
  if (isSupabaseConfigured() && !userId.startsWith('guest-')) {
    const { data } = await getSupabase()
      .from('profiles')
      .select('is_premium')
      .eq('id', userId)
      .maybeSingle()
    return Boolean(data?.is_premium)
  }

  if (readLocalPremiumIds().includes(userId)) return true
  if (!email) return false
  try {
    const raw = localStorage.getItem(PREMIUM_KEY)
    if (!raw) return false
    const emails = JSON.parse(raw) as string[]
    return emails.some((e) => e.toLowerCase() === email.trim().toLowerCase())
  } catch {
    return false
  }
}

export async function activatePremium(userId: string, email?: string): Promise<void> {
  if (isSupabaseConfigured() && !userId.startsWith('guest-')) {
    await getSupabase().from('profiles').update({ is_premium: true }).eq('id', userId)
    return
  }

  const ids = readLocalPremiumIds()
  if (!ids.includes(userId)) {
    ids.push(userId)
    localStorage.setItem(LOCAL_PREMIUM_IDS, JSON.stringify(ids))
  }
  if (email) {
    try {
      const raw = localStorage.getItem(PREMIUM_KEY)
      const list = raw ? (JSON.parse(raw) as string[]) : []
      const normalized = email.trim().toLowerCase()
      if (!list.includes(normalized)) {
        list.push(normalized)
        localStorage.setItem(PREMIUM_KEY, JSON.stringify(list))
      }
    } catch {
      /* ignore */
    }
  }
}

export function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}
