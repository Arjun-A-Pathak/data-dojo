import { useCallback, useEffect, useState } from 'react'
import { useQueryStates } from 'nuqs'
import { AdminPanel } from './components/AdminPanel'
import { LessonPractice } from './components/LessonPractice'
import { LoginScreen } from './components/LoginScreen'
import { PremiumModal } from './components/PremiumModal'
import { ProgressPanel } from './components/ProgressPanel'
import { SiteHeader } from './components/SiteHeader'
import { TutorialCatalog } from './components/TutorialCatalog'
import { getLessonByQuestionId } from './data/curriculum'
import { mergeQuestions } from './data/questionBank'
import { getSession, logout } from './lib/auth'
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
    let cancelled = false
    ;(async () => {
      const s = await getSession()
      if (cancelled) return
      setSession(s)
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

  if (!session) {
    return (
      <LoginScreen
        onAuthed={(s) => {
          setSession(s)
          void (async () => {
            setProgress(await loadProgress(s.id, s.email))
            await refreshCustomQuestions()
          })()
        }}
      />
    )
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
        <div className="warn-banner" role="status" style={{ margin: 0, borderRadius: 0 }}>
          Progress stays on this device. Cloud sync isn’t connected yet — practice still works.
        </div>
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
