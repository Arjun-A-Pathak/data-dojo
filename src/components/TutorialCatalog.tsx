import { useEffect, useMemo, useState } from 'react'
import { useQueryState } from 'nuqs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { OptionSelect } from '@/components/ui/option-select'
import { buildCurriculum, type TrackLevel } from '../data/curriculum'
import { activatePremium, isLessonPremium } from '../lib/premium'
import type { ProgressMap } from '../lib/progress'
import { summarizeProgress } from '../lib/progress'
import { PAGE_SIZES, resolvePageSize, urlPageSize } from '../lib/urlState'
import type { BankQuestion, SessionUser } from '../types'
import { PremiumModal } from './PremiumModal'
import { SiteHeader } from './SiteHeader'

type DifficultyFilter = 'all' | TrackLevel

const FILTERS: { id: DifficultyFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'basic', label: 'Easy' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Hard' },
]

interface TutorialCatalogProps {
  session: SessionUser
  progress: ProgressMap
  customQuestions?: BankQuestion[]
  onOpenQuestion: (questionId: string) => void
  onOpenProgress: () => void
  onOpenAdmin?: () => void
  onLogout: () => void
  onPremiumChange?: () => void
}

export function TutorialCatalog({
  session,
  progress,
  customQuestions = [],
  onOpenQuestion,
  onOpenProgress,
  onOpenAdmin,
  onLogout,
  onPremiumChange,
}: TutorialCatalogProps) {
  const { lessons } = useMemo(() => buildCurriculum(customQuestions), [customQuestions])
  const total = lessons.length
  const summary = summarizeProgress(progress, total)
  const premium = session.isPremium || session.isAdmin
  const [premiumOpen, setPremiumOpen] = useState(false)
  const [filter, setFilter] = useState<DifficultyFilter>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [size, setSize] = useQueryState('size', urlPageSize)
  const pageSize = resolvePageSize(size)

  const counts = useMemo(() => {
    const map: Record<DifficultyFilter, number> = {
      all: lessons.length,
      basic: 0,
      intermediate: 0,
      advanced: 0,
    }
    for (const lesson of lessons) map[lesson.level] += 1
    return map
  }, [lessons])

  const nextLesson = useMemo(
    () => lessons.find((l) => !progress[l.question.id]?.solved) ?? lessons[0],
    [lessons, progress],
  )

  const filtered = useMemo(() => {
    const byLevel = filter === 'all' ? lessons : lessons.filter((l) => l.level === filter)
    const q = search.trim().toLowerCase()
    if (!q) return byLevel
    return byLevel.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.lessonCode.includes(q) ||
        l.question.prompt.toLowerCase().includes(q),
    )
  }, [lessons, filter, search])

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const pageLessons = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage, pageSize])

  useEffect(() => {
    setPage(1)
  }, [filter, search, pageSize])

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  function tryOpenQuestion(id: string, level: TrackLevel) {
    if (isLessonPremium(level) && !premium) {
      setPremiumOpen(true)
      return
    }
    onOpenQuestion(id)
  }

  const continueLabel =
    !nextLesson
      ? 'Browse lessons'
      : summary.solved === 0
        ? `Start lesson ${nextLesson.lessonCode}`
        : summary.solved === summary.total
          ? 'Review first lesson'
          : `Continue · Lesson ${nextLesson.lessonCode}`

  const filterHeading =
    filter === 'all'
      ? 'Lessons'
      : FILTERS.find((f) => f.id === filter)?.label ?? 'Lessons'

  return (
    <div className="dl-shell">
      <SiteHeader
        session={session}
        isPremium={premium}
        active="learn"
        onLearn={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onProgress={onOpenProgress}
        onAdmin={onOpenAdmin}
        onPremium={() => setPremiumOpen(true)}
        onLogout={onLogout}
      />

      <section className="dl-hero">
        <h1>Practice SQL the way the engine thinks</h1>
        <p className="dl-hero-lead">
          Write interview queries against live tables. Run them. See each JOIN, filter, and
          aggregation the engine actually performs.
        </p>
        <div className="dl-hero-actions">
          <Button
            type="button"
            size="lg"
            onClick={() => {
              if (!nextLesson) return
              tryOpenQuestion(nextLesson.question.id, nextLesson.level)
            }}
          >
            {continueLabel}
          </Button>
        </div>
        <p className="dl-progress-line">
          {summary.solved}/{summary.total} solved
          {premium ? ' · Premium' : ' · Easy lessons are free'}
        </p>
      </section>

      <main className="dl-main">
        <div className="dl-catalog-toolbar">
          <div>
            <h2 className="dl-section-title">{filterHeading}</h2>
            <p className="dl-section-blurb">
              {filtered.length} {filtered.length === 1 ? 'lesson' : 'lessons'}
            </p>
          </div>
          <div className="dl-toolbar-controls">
            <label className="dl-search-label">
              <span className="sr-only">Search lessons</span>
              <Input
                className="dl-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title"
              />
            </label>
            <div className="dl-filter-row" role="group" aria-label="Difficulty filter">
              {FILTERS.map((f) => (
                <Button
                  key={f.id}
                  type="button"
                  variant={filter === f.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                  <span className="dl-filter-count">{counts[f.id]}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>

        {pageLessons.length === 0 ? (
          <p className="muted">No lessons match this filter. Clear search or pick another difficulty.</p>
        ) : (
          <div className="dl-lesson-list">
            {pageLessons.map((lesson) => {
              const solved = Boolean(progress[lesson.question.id]?.solved)
              const lessonLocked = isLessonPremium(lesson.level) && !premium
              const difficultyLabel =
                lesson.level === 'basic'
                  ? 'Easy'
                  : lesson.level === 'intermediate'
                    ? 'Intermediate'
                    : 'Hard'
              return (
                <Button
                  key={lesson.question.id}
                  type="button"
                  variant="outline"
                  className={`dl-lesson h-auto w-full flex-col items-start justify-start gap-2 whitespace-normal px-4 py-3 text-left font-normal ${solved ? 'solved' : ''} ${lessonLocked ? 'locked' : ''}`}
                  onClick={() => tryOpenQuestion(lesson.question.id, lesson.level)}
                >
                  <div className="dl-lesson-meta">
                    <span className="dl-lesson-code">Lesson {lesson.lessonCode}</span>
                    <span className="dl-lesson-tags">
                      <span className={`dl-diff-pill ${lesson.level}`}>{difficultyLabel}</span>
                      {lessonLocked ? <span className="dd-lock-pill">Premium</span> : null}
                      {solved ? <span className="dl-solved-tag">Solved</span> : null}
                    </span>
                  </div>
                  <h3>{lesson.title}</h3>
                  <span className="dl-start">
                    {lessonLocked ? 'Unlock with Premium' : solved ? 'Review' : 'Start'}
                  </span>
                </Button>
              )
            })}
          </div>
        )}

        {filtered.length > 0 ? (
          <nav className="dl-pagination" aria-label="Lesson pages">
            <label className="dl-page-size">
              <span>Rows</span>
              <OptionSelect
                value={String(pageSize)}
                ariaLabel="Lessons per page"
                className="w-fit"
                onValueChange={(value) => {
                  void setSize(Number(value))
                  setPage(1)
                }}
                options={PAGE_SIZES.map((n) => ({ value: String(n), label: `${n} per page` }))}
              />
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <div className="dl-page-numbers">
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                <Button
                  key={n}
                  type="button"
                  variant={n === safePage ? 'default' : 'ghost'}
                  size="icon-sm"
                  onClick={() => setPage(n)}
                  aria-current={n === safePage ? 'page' : undefined}
                >
                  {n}
                </Button>
              ))}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage >= pageCount}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            >
              Next
            </Button>
          </nav>
        ) : null}
      </main>

      <footer className="dl-footer">
        <p>© {new Date().getFullYear()} DataDojo</p>
      </footer>

      <PremiumModal
        open={premiumOpen}
        onClose={() => setPremiumOpen(false)}
        onActivate={() => {
          void activatePremium(session.id, session.email).then(() => {
            setPremiumOpen(false)
            onPremiumChange?.()
          })
        }}
      />
    </div>
  )
}
