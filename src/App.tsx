import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryStates } from 'nuqs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AdminPanel } from './components/AdminPanel'
import { LessonPractice } from './components/LessonPractice'
import { LoginScreen } from './components/LoginScreen'
import { PremiumModal } from './components/PremiumModal'
import { ProgressPanel } from './components/ProgressPanel'
import { SiteHeader } from './components/SiteHeader'
import { TutorialCatalog } from './components/TutorialCatalog'
import { getLessonByQuestionId } from './data/curriculum'
import { mergeQuestions } from './data/questionBank'
import {
  clearPasswordRecovery,
  getAuthLinkError,
  getSession,
  isPasswordRecoveryPending,
  logout,
  subscribePasswordRecovery,
} from './lib/auth'
import {
  addCustomQuestion,
  bulkUpsertCustomQuestions,
  deleteCustomQuestion,
  loadCustomQuestions,
  resolveStoreMode,
  updateCustomQuestion,
  type QuestionStoreMode,
} from './lib/customQuestions'
import { activatePremium, isLessonPremium } from './lib/premium'
import { loadProgress, type ProgressMap } from './lib/progress'
import { isSupabaseConfigured } from './lib/supabaseClient'
import type { BankQuestion, SessionUser } from './types'
import { urlQuestion, urlView } from './lib/urlState'

function App() {
  const [session, setSession] = useState<SessionUser | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [recovery, setRecovery] = useState(() => isPasswordRecoveryPending())
  const openedFromRecovery = useRef(recovery)
  const [authNotice, setAuthNotice] = useState<string | null>(() => getAuthLinkError())
  const [{ view, question: questionId }, setUrl] = useQueryStates(
    {
      view: urlView,
      question: urlQuestion,
    },
    { history: 'push' },
  )
  const [customQuestions, setCustomQuestions] = useState<BankQuestion[]>([])
  const [progress, setProgress] = useState<ProgressMap>({})
  const [premiumOpen, setPremiumOpen] = useState(false)
  const [adminLoading, setAdminLoading] = useState(false)
  const [storeMode, setStoreMode] = useState<QuestionStoreMode>(() => resolveStoreMode())

  const refreshCustomQuestions = useCallback(async () => {
    setAdminLoading(true)
    try {
      setCustomQuestions(await loadCustomQuestions())
      setStoreMode(resolveStoreMode())
    } finally {
      setAdminLoading(false)
    }
  }, [])

  useEffect(() => {
    const unsubscribe = subscribePasswordRecovery(() => setRecovery(true))
    let cancelled = false
    ;(async () => {
      const recovering = openedFromRecovery.current || isPasswordRecoveryPending()
      const s = await getSession()
      if (cancelled) return
      if (recovering) {
        if (!s) {
          clearPasswordRecovery()
          setRecovery(false)
          setAuthNotice((current) => current ?? 'That reset link has expired. Request a new one.')
        } else if (isPasswordRecoveryPending()) {
          setRecovery(true)
        }
        // The reset link signs the user in. Keep that session off the app until they save a password.
        setSession(null)
      } else {
        setSession(s)
      }
      if (s) {
        const [p, custom] = await Promise.all([
          loadProgress(s.id, s.email),
          loadCustomQuestions(),
        ])
        if (!cancelled) {
          setProgress(p)
          setCustomQuestions(custom)
          setStoreMode(resolveStoreMode())
        }
      } else {
        const custom = await loadCustomQuestions()
        if (!cancelled) {
          setCustomQuestions(custom)
          setStoreMode(resolveStoreMode())
        }
      }
      if (!cancelled) setAuthReady(true)
    })()
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  const questions = mergeQuestions(customQuestions)
  useEffect(() => {
    if (questions.length && questionId && !questions.some((q) => q.id === questionId)) {
      void setUrl({ question: questions[0].id })
    }
  }, [questions, questionId, setUrl])

  function setView(next: typeof view) {
    void setUrl({ view: next })
  }
  const premium = Boolean(session?.isPremium || session?.isAdmin)

  async function refreshProgress() {
    if (!session) return
    setProgress(await loadProgress(session.id, session.email))
  }

  async function refreshSession() {
    const s = await getSession()
    setSession(s)
    if (s) {
      setProgress(await loadProgress(s.id, s.email))
      await refreshCustomQuestions()
    }
  }

  function openQuestion(id: string) {
    const lesson = getLessonByQuestionId(id, customQuestions)
    if (lesson && isLessonPremium(lesson.level) && !premium) {
      setPremiumOpen(true)
      return
    }
    void setUrl({ view: 'practice', question: id })
  }

  async function handleLogout() {
    await logout()
    setSession(null)
    setProgress({})
    setView('catalog')
  }

  if (!authReady) {
    return (
      <div className="loading-state" role="status">
        Loading your practice lab…
      </div>
    )
  }

  function enterApp(s: SessionUser) {
    clearPasswordRecovery()
    setRecovery(false)
    setAuthNotice(null)
    setSession(s)
    void (async () => {
      setProgress(await loadProgress(s.id, s.email))
      await refreshCustomQuestions()
    })()
  }

  if (recovery) {
    return (
      <LoginScreen
        recovery
        onAuthed={enterApp}
        onExitRecovery={() => {
          clearPasswordRecovery()
          setSession(null)
          void logout().finally(() => {
            setSession(null)
            setRecovery(false)
          })
        }}
      />
    )
  }

  if (!session) {
    return <LoginScreen initialError={authNotice} onAuthed={enterApp} />
  }

  if (view === 'practice') {
    return (
      <>
        <LessonPractice
          session={session}
          questionId={questionId}
          customQuestions={customQuestions}
          onBack={() => {
            void refreshProgress()
            setView('catalog')
          }}
          onOpenProgress={() => {
            void refreshProgress()
            setView('progress')
          }}
          onOpenAdmin={session.isAdmin ? () => setView('admin') : undefined}
          onPremium={() => setPremiumOpen(true)}
          onLogout={() => void handleLogout()}
          onChangeQuestion={(id) => {
            const lesson = getLessonByQuestionId(id, customQuestions)
            if (lesson && isLessonPremium(lesson.level) && !premium) {
              setPremiumOpen(true)
              return
            }
            void setUrl({ question: id })
          }}
          onProgressChange={setProgress}
        />
        <PremiumModal
          open={premiumOpen}
          onClose={() => setPremiumOpen(false)}
          onActivate={() => {
            void (async () => {
              await activatePremium(session.id, session.email)
              await refreshSession()
              setPremiumOpen(false)
            })()
          }}
        />
      </>
    )
  }

  if (view === 'progress') {
    return (
      <div className="dl-shell">
        <SiteHeader
          session={session}
          isPremium={premium}
          active="progress"
          onLearn={() => setView('catalog')}
          onProgress={() => setView('progress')}
          onAdmin={session.isAdmin ? () => setView('admin') : undefined}
          onPremium={() => setPremiumOpen(true)}
          onLogout={() => void handleLogout()}
        />
        <div className="dl-main">
          <ProgressPanel
            questions={questions}
            progress={progress}
            onOpenQuestion={openQuestion}
          />
        </div>
        <PremiumModal
          open={premiumOpen}
          onClose={() => setPremiumOpen(false)}
          onActivate={() => {
            void (async () => {
              await activatePremium(session.id, session.email)
              await refreshSession()
              setPremiumOpen(false)
            })()
          }}
        />
      </div>
    )
  }

  if (view === 'admin' && session.isAdmin) {
    return (
      <div className="dl-shell">
        <SiteHeader
          session={session}
          isPremium={premium}
          active="admin"
          onLearn={() => setView('catalog')}
          onProgress={() => setView('progress')}
          onAdmin={() => setView('admin')}
          onPremium={() => setPremiumOpen(true)}
          onLogout={() => void handleLogout()}
        />
        <div className="dl-main">
          <AdminPanel
            customQuestions={customQuestions}
            storeMode={storeMode}
            loading={adminLoading}
            userId={session.id}
            onRefresh={() => void refreshCustomQuestions()}
            onAdd={async (q: BankQuestion) => {
              setCustomQuestions(await addCustomQuestion(q, session.id))
            }}
            onUpdate={async (q: BankQuestion) => {
              setCustomQuestions(await updateCustomQuestion(q, session.id))
            }}
            onDelete={async (id: string) => {
              setCustomQuestions(await deleteCustomQuestion(id))
            }}
            onBulkImport={async (qs: BankQuestion[]) => {
              const summary = await bulkUpsertCustomQuestions(qs, session.id)
              setCustomQuestions(summary.questions)
              return summary
            }}
          />
        </div>
      </div>
    )
  }

  return (
    <>
      {!isSupabaseConfigured() ? (
        <Alert className="rounded-none border-x-0 border-t-0">
          <AlertDescription>
            Progress stays on this device. Cloud sync isn’t connected yet — practice still works.
          </AlertDescription>
        </Alert>
      ) : null}
      <TutorialCatalog
        session={session}
        progress={progress}
        customQuestions={customQuestions}
        onOpenQuestion={openQuestion}
        onOpenProgress={() => setView('progress')}
        onOpenAdmin={session.isAdmin ? () => setView('admin') : undefined}
        onLogout={() => void handleLogout()}
        onPremiumChange={() => void refreshSession()}
      />
      <PremiumModal
        open={premiumOpen}
        onClose={() => setPremiumOpen(false)}
        onActivate={() => {
          void (async () => {
            await activatePremium(session.id, session.email)
            await refreshSession()
            setPremiumOpen(false)
          })()
        }}
      />
    </>
  )
}

export default App
