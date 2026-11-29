import { useState } from 'react'
import { curriculumSections } from '../data/curriculum'
import { activatePremium, hasPremium, isLessonPremium } from '../lib/premium'
import type { ProgressMap } from '../lib/progress'
import { summarizeProgress } from '../lib/progress'
import type { SessionUser } from '../types'
import { PremiumModal } from './PremiumModal'
import { SiteHeader } from './SiteHeader'

interface TutorialCatalogProps {
  session: SessionUser
  progress: ProgressMap
  onOpenQuestion: (questionId: string) => void
  onOpenProgress: () => void
  onOpenAdmin?: () => void
  onLogout: () => void
  onPremiumChange?: () => void
}

export function TutorialCatalog({
  session,
  progress,
  onOpenQuestion,
  onOpenProgress,
  onOpenAdmin,
  onLogout,
  onPremiumChange,
}: TutorialCatalogProps) {
  const total = curriculumSections.reduce((n, s) => n + s.lessons.length, 0)
  const summary = summarizeProgress(progress, total)
  const premium = hasPremium(session.email) || session.isAdmin
  const [premiumOpen, setPremiumOpen] = useState(false)
  const [shareNote, setShareNote] = useState<string | null>(null)

  function tryOpenQuestion(id: string, level: 'basic' | 'intermediate' | 'advanced') {
    if (isLessonPremium(level) && !premium) {
      setPremiumOpen(true)
      return
    }
    onOpenQuestion(id)
  }

  async function handleShare() {
    const url = window.location.origin
    try {
      await navigator.clipboard.writeText(url)
      setShareNote('Link copied')
    } catch {
      setShareNote(url)
    }
    window.setTimeout(() => setShareNote(null), 2000)
  }

  return (
    <div className="dl-shell">
      <SiteHeader
        session={session}
        isPremium={premium}
        active="learn"
        onLearn={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onPractice={onOpenProgress}
        onProgress={onOpenProgress}
        onAdmin={onOpenAdmin}
        onPremium={() => setPremiumOpen(true)}
        onShare={() => void handleShare()}
        onLogout={onLogout}
      />

      {shareNote ? <div className="dd-toast">{shareNote}</div> : null}

      <section className="dl-hero">
        <div className="dl-hero-copy">
          <p className="dl-kicker">SQL · Pandas · PySpark practice</p>
          <h1>SQL Tutorial for Data Scientists & Data Analysts</h1>
          <h2>
            Learn enough SQL to ace interviews. Free Basic lessons — unlock Premium for
            Intermediate & Advanced.
          </h2>
          <div className="dl-hero-actions">
            <button
              type="button"
              className="dl-cta"
              onClick={() => {
                const first = curriculumSections[0]?.lessons[0]
                if (first) tryOpenQuestion(first.question.id, first.level)
              }}
            >
              Get Started
            </button>
            {!premium ? (
              <button type="button" className="dd-premium-btn" onClick={() => setPremiumOpen(true)}>
                Premium
              </button>
            ) : null}
          </div>
          <p className="dl-progress-line">
            Progress: {summary.solved}/{summary.total} solved
            {premium ? ' · Premium active' : ' · Free plan'}
          </p>
        </div>
        <div className="dl-hero-art" aria-hidden="true">
          <div className="dl-hero-card">
            <code>
              SELECT name, salary
              <br />
              &nbsp;&nbsp;FROM employees
              <br />
              &nbsp;ORDER BY salary DESC;
            </code>
          </div>
        </div>
      </section>

      <main className="dl-main">
        {curriculumSections.map((section) => {
          const locked = isLessonPremium(section.level) && !premium
          return (
            <section key={section.level} className="dl-section">
              <div className="dl-section-head">
                <h2 className="dl-section-title">{section.heading}</h2>
                {locked ? <span className="dd-lock-pill">Premium</span> : null}
                {!locked && section.level === 'basic' ? (
                  <span className="dd-free-pill">Free</span>
                ) : null}
              </div>
              <p className="dl-section-blurb">{section.blurb}</p>
              <div className="dl-lesson-list">
                {section.lessons.map((lesson) => {
                  const solved = Boolean(progress[lesson.question.id]?.solved)
                  const lessonLocked = isLessonPremium(lesson.level) && !premium
                  return (
                    <button
                      key={lesson.question.id}
                      type="button"
                      className={`dl-lesson ${solved ? 'solved' : ''} ${lessonLocked ? 'locked' : ''}`}
                      onClick={() => tryOpenQuestion(lesson.question.id, lesson.level)}
                    >
                      <div className="dl-lesson-meta">
                        <span className="dl-lesson-code">Lesson {lesson.lessonCode}</span>
                        <span className="dl-lesson-tags">
                          {lessonLocked ? <span className="dd-lock-pill">Premium</span> : null}
                          {solved ? <span className="dl-solved-tag">Solved</span> : null}
                        </span>
                      </div>
                      <h3>
                        {lesson.title} <span className="dl-emoji">{lesson.emoji}</span>
                      </h3>
                      <p>{lesson.blurb}</p>
                      <span className="dl-start">
                        {lessonLocked ? 'Unlock with Premium' : 'Start Now'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </main>

      <footer className="dl-footer">
        <p>© {new Date().getFullYear()} DataDojo — practice SQL, Pandas, and PySpark.</p>
      </footer>

      <PremiumModal
        open={premiumOpen}
        onClose={() => setPremiumOpen(false)}
        onActivate={() => {
          activatePremium(session.email)
          setPremiumOpen(false)
          onPremiumChange?.()
        }}
      />
    </div>
  )
}
