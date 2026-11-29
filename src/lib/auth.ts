import { ADMIN_EMAILS } from '../config'
import type { DemoUser, SessionUser } from '../types'

const USERS_KEY = 'querylab_users'
const SESSION_KEY = 'querylab_session'

/** Public demo learner only — admin is never seeded with a password. */
const seedUsers: DemoUser[] = [
  { email: 'demo@querylab.app', name: 'Demo Learner', password: 'demo123', isAdmin: false },
]

function withAdminFlag(user: DemoUser): DemoUser {
  const isAdmin = ADMIN_EMAILS.some((e) => e.toLowerCase() === user.email.toLowerCase())
  return { ...user, isAdmin }
}

function readUsers(): DemoUser[] {
  const raw = localStorage.getItem(USERS_KEY)
  if (!raw) {
    localStorage.setItem(USERS_KEY, JSON.stringify(seedUsers))
    return seedUsers.map(withAdminFlag)
  }
  try {
    let parsed = JSON.parse(raw) as DemoUser[]
    let changed = false

    // Remove old demo admin seed that shipped with a public password
    const before = parsed.length
    parsed = parsed.filter(
      (u) =>
        !(
          u.email.toLowerCase() === 'arjunpathak2018@gmail.com' &&
          u.password === 'admin123'
        ) &&
        u.email.toLowerCase() !== 'admin@querylab.app' &&
        u.email.toLowerCase() !== 'teacher@querylab.app',
    )
    if (parsed.length !== before) changed = true

    for (const seed of seedUsers) {
      if (!parsed.some((u) => u.email.toLowerCase() === seed.email.toLowerCase())) {
        parsed.push(seed)
        changed = true
      }
    }
    if (changed) writeUsers(parsed)
    return parsed.map(withAdminFlag)
  } catch {
    localStorage.setItem(USERS_KEY, JSON.stringify(seedUsers))
    return seedUsers.map(withAdminFlag)
  }
}

function writeUsers(users: DemoUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function toSession(user: DemoUser): SessionUser {
  const flagged = withAdminFlag(user)
  return { email: flagged.email, name: flagged.name, isAdmin: Boolean(flagged.isAdmin) }
}

export function getSession(): SessionUser | null {
  const raw = localStorage.getItem(SESSION_KEY)
  if (!raw) return null
  try {
    const session = JSON.parse(raw) as SessionUser
    return {
      ...session,
      isAdmin: ADMIN_EMAILS.some((e) => e.toLowerCase() === session.email.toLowerCase()),
    }
  } catch {
    return null
  }
}

export function logout() {
  localStorage.removeItem(SESSION_KEY)
}

export function login(email: string, password: string): SessionUser {
  const users = readUsers()
  const user = users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password,
  )
  if (!user) {
    throw new Error('Invalid email or password')
  }
  const session = toSession(user)
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export function signup(name: string, email: string, password: string): SessionUser {
  const users = readUsers()
  const normalized = email.trim().toLowerCase()
  if (users.some((u) => u.email.toLowerCase() === normalized)) {
    throw new Error('An account with this email already exists — log in instead')
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters')
  }
  const user: DemoUser = {
    name: name.trim(),
    email: normalized,
    password,
    isAdmin: ADMIN_EMAILS.some((e) => e.toLowerCase() === normalized),
  }
  users.push(user)
  writeUsers(users)
  const session = toSession(user)
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export function isAdminEmail(email: string): boolean {
  return ADMIN_EMAILS.some((e) => e.toLowerCase() === email.trim().toLowerCase())
}
