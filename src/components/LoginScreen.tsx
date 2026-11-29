import { useState, type FormEvent } from 'react'
import { login, loginDemoLearner, signup } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabaseClient'
import type { SessionUser } from '../types'

interface LoginScreenProps {
  onAuthed: (session: SessionUser) => void
}

export function LoginScreen({ onAuthed }: LoginScreenProps) {
  const [tab, setTab] = useState<'login' | 'signup'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const cloud = isSupabaseConfigured()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const session =
        tab === 'login'
          ? await login(email, password)
          : await signup(name, email, password)
      onAuthed(session)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed'
      setError(message)
      if (/rate limit|already registered|Confirm user|Log in/i.test(message)) {
        setTab('login')
      }
    } finally {
      setBusy(false)
    }
  }

  async function fillDemoLearner() {
    setBusy(true)
    setError(null)
    try {
      onAuthed(await loginDemoLearner())
    } catch (err) {
      setTab('login')
      setEmail('demo@querylab.app')
      setPassword('demo123')
      setError(err instanceof Error ? err.message : 'Demo login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-visual" aria-hidden="true">
        <div className="auth-grid" />
        <div className="auth-copy">
          <h1>Practice SQL the way the engine thinks.</h1>
          <p>
            {cloud
              ? 'Sign in to keep progress. Queries run on live PostgreSQL, then you see how the engine executed them.'
              : 'Accounts stay on this device. Practice still runs — cloud sync isn’t connected yet.'}
          </p>
        </div>
      </div>

      <div className="auth-card">
        <p className="auth-product">DataDojo</p>
        <div className="auth-tabs">
          <button
            type="button"
            className={tab === 'login' ? 'active' : ''}
            onClick={() => {
              setTab('login')
              setError(null)
            }}
          >
            Log in
          </button>
          <button
            type="button"
            className={tab === 'signup' ? 'active' : ''}
            onClick={() => {
              setTab('signup')
              setError(null)
            }}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="auth-form" autoComplete="on">
          {tab === 'signup' ? (
            <label>
              Name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                autoComplete="name"
                required
              />
            </label>
          ) : null}

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              autoComplete="username"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              required
            />
          </label>

          {error ? (
            <div className="error-banner" role="alert">
              {error}
            </div>
          ) : null}

          <button type="submit" className="primary-btn wide" disabled={busy}>
            {busy ? 'Please wait…' : tab === 'login' ? 'Enter practice lab' : 'Create my account'}
          </button>
        </form>

        <p className="auth-hint">
          Already have an account? Use <strong>Log in</strong>. If you just signed up, check
          email then log in — don’t sign up again.
          <br />
          <button
            type="button"
            className="linkish"
            disabled={busy}
            onClick={() => void fillDemoLearner()}
          >
            Try the shared demo learner
          </button>
        </p>
      </div>
    </div>
  )
}
