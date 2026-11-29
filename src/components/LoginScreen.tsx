import { useState, type FormEvent } from 'react'
import { login, signup } from '../lib/auth'
import type { SessionUser } from '../types'

interface LoginScreenProps {
  onAuthed: (session: SessionUser) => void
}

export function LoginScreen({ onAuthed }: LoginScreenProps) {
  const [tab, setTab] = useState<'login' | 'signup'>('signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      const session =
        tab === 'login'
          ? login(email, password)
          : signup(name, email, password)
      onAuthed(session)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    }
  }

  function fillDemoLearner() {
    setTab('login')
    setEmail('demo@querylab.app')
    setPassword('demo123')
    setError(null)
  }

  return (
    <div className="auth-shell">
      <div className="auth-visual" aria-hidden="true">
        <div className="auth-grid" />
        <div className="auth-copy">
          <p className="eyebrow">DataDojo</p>
          <h1>Practice SQL the way the engine thinks.</h1>
          <p>
            Create your own account to practice. Your progress stays on your
            device — shared links always open at login for each person.
          </p>
        </div>
      </div>

      <div className="auth-card">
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

        <form onSubmit={handleSubmit} className="auth-form" autoComplete="on">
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

          {error ? <div className="error-banner">{error}</div> : null}

          <button type="submit" className="primary-btn wide">
            {tab === 'login' ? 'Enter practice lab' : 'Create my account'}
          </button>
        </form>

        <p className="auth-hint">
          New here? Use <strong>Sign up</strong> with your own email — you will
          not be logged into anyone else&apos;s account.
          <br />
          <button type="button" className="linkish" onClick={fillDemoLearner}>
            Or try the shared demo learner
          </button>
        </p>
      </div>
    </div>
  )
}
