import { ADMIN_EMAILS } from '../config'
import type { SessionUser } from '../types'
import { hasLocalDataToMigrate, migrateLocalDataToCloud } from './migrateLocal'
import { getSupabase, isSupabaseConfigured } from './supabaseClient'

const GUEST_SESSION_KEY = 'datadojo_guest_session'
const LOCAL_USERS_KEY = 'datadojo_local_users_v2'

interface LocalUser {
  id: string
  email: string
  name: string
  passwordHash: string
  isAdmin: boolean
  isPremium: boolean
}

function isAdminEmail(email: string): boolean {
  return ADMIN_EMAILS.some((e) => e.toLowerCase() === email.trim().toLowerCase())
}

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`datadojo:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function readLocalUsers(): LocalUser[] {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY)
    return raw ? (JSON.parse(raw) as LocalUser[]) : []
  } catch {
    return []
  }
}

function writeLocalUsers(users: LocalUser[]) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users))
}

function toSession(user: {
  id: string
  email: string
  name: string
  isAdmin: boolean
  isPremium?: boolean
  isGuest?: boolean
}): SessionUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    isAdmin: Boolean(user.isAdmin),
    isPremium: Boolean(user.isPremium),
    isGuest: Boolean(user.isGuest),
  }
}

async function profileToSession(userId: string, email: string, name: string): Promise<SessionUser> {
  const sb = getSupabase()
  const { data } = await sb
    .from('profiles')
    .select('name, is_admin, is_premium, email')
    .eq('id', userId)
    .maybeSingle()

  return toSession({
    id: userId,
    email: data?.email ?? email,
    name: data?.name ?? name,
    isAdmin: Boolean(data?.is_admin) || isAdminEmail(email),
    isPremium: Boolean(data?.is_premium),
  })
}

export async function getSession(): Promise<SessionUser | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabase()
    const { data } = await sb.auth.getSession()
    const user = data.session?.user
    if (!user?.email) return null
    return profileToSession(
      user.id,
      user.email,
      (user.user_metadata?.name as string) || user.email.split('@')[0],
    )
  }

  try {
    const raw = localStorage.getItem(GUEST_SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw) as SessionUser
  } catch {
    return null
  }
}

export async function logout(): Promise<void> {
  if (isSupabaseConfigured()) {
    await getSupabase().auth.signOut()
  }
  localStorage.removeItem(GUEST_SESSION_KEY)
}

export async function login(email: string, password: string): Promise<SessionUser> {
  const normalized = email.trim().toLowerCase()

  if (isSupabaseConfigured()) {
    const sb = getSupabase()
    const { data, error } = await sb.auth.signInWithPassword({
      email: normalized,
      password,
    })
    if (error || !data.user?.email) {
      const msg = error?.message || 'Invalid email or password'
      if (/not confirmed|confirm/i.test(msg)) {
        throw new Error(
          'Email not confirmed. In Supabase: Authentication → Users → open your user → Confirm email. Or disable “Confirm email” under Authentication → Providers → Email, then sign up again.',
        )
      }
      if (/invalid login/i.test(msg)) {
        throw new Error(
          'Invalid login credentials. Use the exact password from Sign up (not an old local/demo password). If unsure: Authentication → Users → delete the user, turn off Confirm email, then Sign up again.',
        )
      }
      throw new Error(msg)
    }
    const session = await profileToSession(
      data.user.id,
      data.user.email,
      (data.user.user_metadata?.name as string) || normalized.split('@')[0],
    )
    if (hasLocalDataToMigrate(normalized)) {
      await migrateLocalDataToCloud(session.id, session.email)
    }
    return session
  }

  const users = readLocalUsers()
  const hash = await hashPassword(password)
  const user = users.find((u) => u.email === normalized && u.passwordHash === hash)
  if (!user) throw new Error('Invalid email or password')
  const session = toSession(user)
  localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(session))
  return session
}

export async function signup(name: string, email: string, password: string): Promise<SessionUser> {
  const normalized = email.trim().toLowerCase()
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters')
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabase()
    const { data, error } = await sb.auth.signUp({
      email: normalized,
      password,
      options: { data: { name: name.trim() } },
    })
    if (error) {
      if (/rate limit|over_email_send_rate_limit/i.test(error.message)) {
        throw new Error(
          'Too many sign-up emails just now. If you already have an account, use Log in. Otherwise wait a minute and try Sign up again.',
        )
      }
      throw new Error(error.message)
    }
    if (!data.user?.email) {
      throw new Error('Check your email to confirm signup, then log in.')
    }
    // Already registered (Supabase returns user with empty identities, no session)
    if (!data.session && (data.user.identities?.length ?? 0) === 0) {
      throw new Error(
        'This email already has an account. Log in instead.',
      )
    }
    // Email confirmation enabled → user exists but no session until they confirm
    if (!data.session) {
      throw new Error(
        'Account created. Check your email to confirm, then Log in — don’t sign up again.',
      )
    }
    // Ensure profile row exists even if trigger is slow
    await sb.from('profiles').upsert({
      id: data.user.id,
      email: normalized,
      name: name.trim(),
      is_admin: isAdminEmail(normalized),
    })
    const session = await profileToSession(data.user.id, normalized, name.trim())
    if (hasLocalDataToMigrate(normalized)) {
      await migrateLocalDataToCloud(session.id, session.email)
    }
    return session
  }

  const users = readLocalUsers()
  if (users.some((u) => u.email === normalized)) {
    throw new Error('An account with this email already exists — log in instead')
  }
  const user: LocalUser = {
    id: crypto.randomUUID(),
    email: normalized,
    name: name.trim(),
    passwordHash: await hashPassword(password),
    isAdmin: isAdminEmail(normalized),
    isPremium: false,
  }
  users.push(user)
  writeLocalUsers(users)
  const session = toSession(user)
  localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(session))
  return session
}

/** Shared demo learner for local mode; with Supabase, uses the same credentials if the user exists. */
export async function loginDemoLearner(): Promise<SessionUser> {
  const email = 'demo@querylab.app'
  const password = 'demo123'
  try {
    return await login(email, password)
  } catch {
    return signup('Demo Learner', email, password)
  }
}

export function continueAsGuest(): SessionUser {
  const session = toSession({
    id: `guest-${crypto.randomUUID()}`,
    email: `guest-${Date.now()}@local`,
    name: 'Guest',
    isAdmin: false,
    isPremium: false,
    isGuest: true,
  })
  localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(session))
  return session
}

export { isAdminEmail }
