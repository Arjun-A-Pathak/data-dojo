import { useState } from 'react'
import { AdminPanel } from './components/AdminPanel'
import { LessonPractice } from './components/LessonPractice'
import { LoginScreen } from './components/LoginScreen'
import { PremiumModal } from './components/PremiumModal'
import { ProgressPanel } from './components/ProgressPanel'
import { SiteHeader } from './components/SiteHeader'
import { TutorialCatalog } from './components/TutorialCatalog'
import { curriculumLessons, getLessonByQuestionId } from './data/curriculum'
import { mergeQuestions } from './data/questionBank'
import { getSession, logout } from './lib/auth'
import {
  addCustomQuestion,
  deleteCustomQuestion,
  loadCustomQuestions,
} from './lib/customQuestions'
import { activatePremium, hasPremium, isLessonPremium } from './lib/premium'
import { loadProgress } from './lib/progress'
import type { BankQuestion, SessionUser } from './types'

type View = 'catalog' | 'practice' | 'progress' | 'admin'

function App() {
  const [session, setSession] = useState<SessionUser | null>(() => getSession())
  const [view, setView] = useState<View>('catalog')
  const [questionId, setQuestionId] = useState(curriculumLessons[0]?.question.id ?? 'q001')
  const [customQuestions, setCustomQuestions] = useState(() => loadCustomQuestions())
  const [progressTick, setProgressTick] = useState(0)
  const [premiumTick, setPremiumTick] = useState(0)
  const [premiumOpen, setPremiumOpen] = useState(false)
  const questions = mergeQuestions(customQuestions)
  const progress = session ? loadProgress(session.email) : {}
  void progressTick
  void premiumTick

  if (!session) {
    return <LoginScreen onAuthed={setSession} />
  }

  const premium = hasPremium(session.email) || session.isAdmin

  function openQuestion(id: string) {
    const lesson = getLessonByQuestionId(id)
    if (lesson && isLessonPremium(lesson.level) && !hasPremium(session!.email) && !session!.isAdmin) {
      setPremiumOpen(true)
      return
    }
    setQuestionId(id)
    setView('practice')
  }

  function handleLogout() {
    logout()
    setSession(null)
    setView('catalog')
  }

  function refreshProgress() {
    setProgressTick((n) => n + 1)
  }

  function refreshPremium() {
    setPremiumTick((n) => n + 1)
  }

  if (view === 'practice') {
    return (
      <LessonPractice
        session={session}
        questionId={questionId}
        onBack={() => {
          refreshProgress()
          setView('catalog')
        }}
        onLogout={handleLogout}
        onChangeQuestion={(id) => {
          const lesson = getLessonByQuestionId(id)
          if (
            lesson &&
            isLessonPremium(lesson.level) &&
            !hasPremium(session.email) &&
            !session.isAdmin
          ) {
            setPremiumOpen(true)
            return
          }
          setQuestionId(id)
        }}
      />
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
          onPractice={() => setView('progress')}
          onProgress={() => setView('progress')}
          onAdmin={session.isAdmin ? () => setView('admin') : undefined}
          onPremium={() => setPremiumOpen(true)}
          onShare={() => {
            void navigator.clipboard.writeText(window.location.origin)
          }}
          onLogout={handleLogout}
        />
        <div className="dl-main">
          <ProgressPanel
            questions={questions}
            progress={loadProgress(session.email)}
            onOpenQuestion={openQuestion}
          />
        </div>
        <PremiumModal
          open={premiumOpen}
          onClose={() => setPremiumOpen(false)}
          onActivate={() => {
            activatePremium(session.email)
            setPremiumOpen(false)
            refreshPremium()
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
          onPractice={() => setView('progress')}
          onProgress={() => setView('progress')}
          onAdmin={() => setView('admin')}
          onPremium={() => setPremiumOpen(true)}
          onLogout={handleLogout}
        />
        <div className="dl-main">
          <AdminPanel
            customQuestions={customQuestions}
            onAdd={(q: BankQuestion) => setCustomQuestions(addCustomQuestion(q))}
            onDelete={(id: string) => setCustomQuestions(deleteCustomQuestion(id))}
          />
        </div>
      </div>
    )
  }

  return (
    <>
      <TutorialCatalog
        session={session}
        progress={progress}
        onOpenQuestion={openQuestion}
        onOpenProgress={() => setView('progress')}
        onOpenAdmin={session.isAdmin ? () => setView('admin') : undefined}
        onLogout={handleLogout}
        onPremiumChange={refreshPremium}
      />
      <PremiumModal
        open={premiumOpen}
        onClose={() => setPremiumOpen(false)}
        onActivate={() => {
          activatePremium(session.email)
          setPremiumOpen(false)
          refreshPremium()
        }}
      />
    </>
  )
}

export default App
