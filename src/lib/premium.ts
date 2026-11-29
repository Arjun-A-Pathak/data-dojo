import type { TrackLevel } from '../data/curriculum'

const PREMIUM_KEY = 'datadojo_premium_emails'

/** Basic track is free; Intermediate + Advanced need Premium. */
export function isLessonPremium(level: TrackLevel): boolean {
  return level !== 'basic'
}

export function readPremiumEmails(): string[] {
  try {
    const raw = localStorage.getItem(PREMIUM_KEY)
    if (!raw) return []
    return JSON.parse(raw) as string[]
  } catch {
    return []
  }
}

export function hasPremium(email: string): boolean {
  return readPremiumEmails().some((e) => e.toLowerCase() === email.trim().toLowerCase())
}

export function activatePremium(email: string) {
  const list = readPremiumEmails()
  const normalized = email.trim().toLowerCase()
  if (!list.includes(normalized)) {
    list.push(normalized)
    localStorage.setItem(PREMIUM_KEY, JSON.stringify(list))
  }
}

export function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}
