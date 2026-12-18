import { useState, type FormEvent, type ReactNode } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  login,
  loginDemoLearner,
  requestPasswordReset,
  resetLocalPassword,
  signup,
  updatePassword,
} from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabaseClient'
import type { SessionUser } from '../types'

interface LoginScreenProps {
  onAuthed: (session: SessionUser) => void
  /** Opened from the password-reset email link. */
  recovery?: boolean
  initialError?: string | null
  onExitRecovery?: () => void
}

export function LoginScreen({
  onAuthed,
  recovery = false,
  initialError = null,
  onExitRecovery,
}: LoginScreenProps) {
  const [tab, setTab] = useState<'login' | 'signup'>('login')
  const [panel, setPanel] = useState<'auth' | 'forgot'>(recovery ? 'forgot' : 'auth')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(initialError)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const cloud = isSupabaseConfigured()

  function passwordsMatch(): boolean {
    if (password !== confirm) {
      setError('Passwords do not match')
      return false
    }
    return true
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setInfo(null)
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

  async function handleForgot(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setInfo(null)
    if (!cloud && !passwordsMatch()) return
    setBusy(true)
    try {
      if (cloud) {
        await requestPasswordReset(email)
        setInfo(
          'If an account exists for that email, a reset link is on its way. Open it on this device to choose a new password.',
        )
      } else {
        onAuthed(await resetLocalPassword(email, password))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password')
    } finally {
      setBusy(false)
    }
  }

  async function handleRecovery(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setInfo(null)
    if (!passwordsMatch()) return
    setBusy(true)
    try {
      onAuthed(await updatePassword(password))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password')
    } finally {
      setBusy(false)
    }
  }

  async function fillDemoLearner() {
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      onAuthed(await loginDemoLearner())
    } catch (err) {
      setTab('login')
      setPanel('auth')
      setEmail('demo@querylab.app')
      setPassword('demo123')
      setError(err instanceof Error ? err.message : 'Demo login failed')
    } finally {
      setBusy(false)
    }
  }

  const visual = recovery
    ? 'Choose a new password, then you’ll land back in the practice lab.'
    : panel === 'forgot'
      ? cloud
        ? 'We’ll email a link that lets you choose a new password.'
        : 'This browser stores your account. Confirm your email and set a new password.'
      : cloud
        ? 'Sign in to keep progress. Queries run on live PostgreSQL, then you see how the engine executed them.'
        : 'Accounts stay on this device. Practice still runs — cloud sync isn’t connected yet.'

  let body: ReactNode
  if (recovery) {
    body = (
      <>
        <div>
          <p className="auth-product">DataDojo</p>
          <h2 className="auth-subhead">Set a new password</h2>
        </div>
        <form onSubmit={(e) => void handleRecovery(e)} className="auth-form" autoComplete="on">
          <PasswordFields
            password={password}
            confirm={confirm}
            onPassword={setPassword}
            onConfirm={setConfirm}
          />
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <Button type="submit" className="w-full" size="lg" disabled={busy}>
            {busy ? 'Please wait…' : 'Save password and continue'}
          </Button>
        </form>
        <p className="auth-hint">
          <Button
            type="button"
            variant="link"
            className="h-auto px-0"
            disabled={busy}
            onClick={() => onExitRecovery?.()}
          >
            Back to log in
          </Button>
        </p>
      </>
    )
  } else if (panel === 'forgot') {
    body = (
      <>
        <div>
          <p className="auth-product">DataDojo</p>
          <h2 className="auth-subhead">Reset password</h2>
        </div>
        <form onSubmit={(e) => void handleForgot(e)} className="auth-form" autoComplete="on">
          <Label className="grid h-auto items-stretch gap-1.5 font-semibold">
            Email
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              autoComplete="username"
              required
            />
          </Label>
          {cloud ? null : (
            <PasswordFields
              password={password}
              confirm={confirm}
              onPassword={setPassword}
              onConfirm={setConfirm}
            />
          )}
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          {info ? (
            <Alert>
              <AlertDescription>{info}</AlertDescription>
            </Alert>
          ) : null}
          <Button type="submit" className="w-full" size="lg" disabled={busy}>
            {busy ? 'Please wait…' : cloud ? 'Email me a reset link' : 'Save new password'}
          </Button>
        </form>
        <p className="auth-hint">
          <Button
            type="button"
            variant="link"
            className="h-auto px-0"
            disabled={busy}
            onClick={() => {
              setPanel('auth')
              setError(null)
              setInfo(null)
              setPassword('')
              setConfirm('')
            }}
          >
            Back to log in
          </Button>
        </p>
      </>
    )
  } else {
    body = (
      <>
        <p className="auth-product">DataDojo</p>
        <Tabs
          value={tab}
          onValueChange={(value) => {
            setTab(value as 'login' | 'signup')
            setError(null)
            setInfo(null)
          }}
        >
          <TabsList className="grid h-11 w-full grid-cols-2 items-center rounded-full p-1 group-data-horizontal/tabs:h-11">
            <TabsTrigger value="login" className="h-full rounded-full py-0">
              Log in
            </TabsTrigger>
            <TabsTrigger value="signup" className="h-full rounded-full py-0">
              Sign up
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <form onSubmit={(e) => void handleSubmit(e)} className="auth-form" autoComplete="on">
          {tab === 'signup' ? (
            <Label className="grid h-auto items-stretch gap-1.5 font-semibold">
              Name
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                autoComplete="name"
                required
              />
            </Label>
          ) : null}

          <Label className="grid h-auto items-stretch gap-1.5 font-semibold">
            Email
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              autoComplete="username"
              required
            />
          </Label>

          <PasswordInput
            id="auth-password"
            label="Password"
            value={password}
            onChange={setPassword}
            placeholder="At least 6 characters"
            autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            labelExtra={
              tab === 'login' ? (
                <Button
                  type="button"
                  variant="link"
                  className="h-auto px-0 text-xs"
                  onClick={() => {
                    setPanel('forgot')
                    setError(null)
                    setInfo(null)
                    setPassword('')
                    setConfirm('')
                  }}
                >
                  Forgot password?
                </Button>
              ) : null
            }
          />

          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" className="w-full" size="lg" disabled={busy}>
            {busy ? 'Please wait…' : tab === 'login' ? 'Enter practice lab' : 'Create my account'}
          </Button>
        </form>

        <p className="auth-hint">
          Already have an account? Use <strong>Log in</strong>. If you just signed up, check
          email then log in — don’t sign up again.
          <br />
          <Button
            type="button"
            variant="link"
            className="h-auto px-0"
            disabled={busy}
            onClick={() => void fillDemoLearner()}
          >
            Try the shared demo learner
          </Button>
        </p>
      </>
    )
  }

  return (
    <div className="auth-shell">
      <div className="auth-visual" aria-hidden="true">
        <div className="auth-grid" />
        <div className="auth-copy">
          <h1>Practice SQL the way the engine thinks.</h1>
          <p>{visual}</p>
        </div>
      </div>

      <Card className="auth-card rounded-none border-0 bg-white/80 shadow-none ring-0">{body}</Card>
    </div>
  )
}

function PasswordFields({
  password,
  confirm,
  onPassword,
  onConfirm,
}: {
  password: string
  confirm: string
  onPassword: (value: string) => void
  onConfirm: (value: string) => void
}) {
  return (
    <>
      <PasswordInput
        id="auth-new-password"
        label="New password"
        value={password}
        onChange={onPassword}
        placeholder="At least 6 characters"
        autoComplete="new-password"
        minLength={6}
      />
      <PasswordInput
        id="auth-confirm-password"
        label="Confirm password"
        value={confirm}
        onChange={onConfirm}
        placeholder="Repeat the new password"
        autoComplete="new-password"
        minLength={6}
      />
    </>
  )
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
      <path
        d="M3 3l18 18M10.6 10.6a3 3 0 004.2 4.2M9.9 5.1A10.8 10.8 0 0112 5c6.5 0 10 7 10 7a18.4 18.4 0 01-3.2 4.2M6.1 6.1C3.8 7.8 2 12 2 12s3.5 7 10 7a10.7 10.7 0 004.1-.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  minLength,
  labelExtra,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  autoComplete: string
  minLength?: number
  labelExtra?: ReactNode
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="auth-password-block">
      <span className="auth-field-head">
        <Label htmlFor={id}>{label}</Label>
        {labelExtra}
      </span>
      <span className="auth-password-wrap">
        <Input
          id={id}
          className="pr-10"
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          minLength={minLength}
          required
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="auth-password-toggle"
          aria-pressed={visible}
          aria-controls={id}
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </Button>
      </span>
    </div>
  )
}
