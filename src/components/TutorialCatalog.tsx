import { useEffect, useMemo, useState } from 'react'
import { useQueryState } from 'nuqs'
import {
  CheckCircle,
  Crown,
  Flash,
  Leaf,
  List,
  Lock,
  NavArrowLeft,
  NavArrowRight,
  Play,
  Refresh,
  Rocket,
  Search,
} from 'iconoir-react'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { OptionSelect } from '@/components/ui/option-select'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { DifficultyIcon } from './DifficultyIcon'
import { buildCurriculum, type TrackLevel } from '../data/curriculum'
import { activatePremium, isLessonPremium } from '../lib/premium'
import type { ProgressMap } from '../lib/progress'
import { summarizeProgress } from '../lib/progress'
import { PAGE_SIZES, resolvePageSize, urlPageSize } from '../lib/urlState'
import type { BankQuestion, SessionUser } from '../types'
import { PremiumModal } from './PremiumModal'
import { SiteHeader } from './SiteHeader'

type DifficultyFilter = 'all' | TrackLevel

const FILTERS: { id: DifficultyFilter; label: string; Icon: typeof List }[] = [
  { id: 'all', label: 'All', Icon: List },
  { id: 'basic', label: 'Easy', Icon: Leaf },
  { id: 'intermediate', label: 'Intermediate', Icon: Flash },
  { id: 'advanced', label: 'Hard', Icon: Rocket },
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
        <div className="dl-hero-actions">
          <Button
            type="button"
            size="lg"
            aria-label={continueLabel}
            onClick={() => {
              if (!nextLesson) return
              tryOpenQuestion(nextLesson.question.id, nextLesson.level)
            }}
          >
            <Play />
            <span className="sm:hidden">{nextLesson ? nextLesson.lessonCode : 'Browse'}</span>
            <span className="hidden sm:inline">{continueLabel}</span>
          </Button>
        </div>
        <p className="dl-progress-line flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5" aria-label={`${summary.solved} of ${summary.total} solved`}>
            <CheckCircle />
            {summary.solved}/{summary.total}
            <span className="hidden sm:inline">solved</span>
          </span>
          {premium ? (
            <span className="inline-flex items-center gap-1.5 text-[#be123c]" role="img" aria-label="Premium">
              <Crown />
              <span className="hidden sm:inline">Premium</span>
            </span>
          ) : null}
        </p>
      </section>

      <main className="dl-main">
        <div className="dl-catalog-toolbar">
          <div>
            <h2 className="dl-section-title">{filterHeading}</h2>
          </div>
          <div className="dl-toolbar-controls">
            <label className="dl-search-label relative">
              <span className="sr-only">Search lessons</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="dl-search pl-9"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
              />
            </label>
            <div className="dl-filter-row" role="group" aria-label="Difficulty filter">
              {FILTERS.map((f) => (
                <Tooltip key={f.id}>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant={filter === f.id ? 'default' : 'outline'}
                      size="sm"
                      aria-label={`${f.label}, ${counts[f.id]} lessons`}
                      aria-pressed={filter === f.id}
                      onClick={() => setFilter(f.id)}
                    >
                      <f.Icon />
                      <span className="hidden md:inline">{f.label}</span>
                      <span className="dl-filter-count">{counts[f.id]}</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="md:hidden">{f.label}</TooltipContent>
                </Tooltip>
              ))}
            </div>
          </div>
        </div>

        {pageLessons.length === 0 ? (
          <p className="muted flex items-center gap-2">
            <Search />
            No matches
          </p>
        ) : (
          <div className="dl-lesson-list">
            {pageLessons.map((lesson) => {
              const solved = Boolean(progress[lesson.question.id]?.solved)
              const lessonLocked = isLessonPremium(lesson.level) && !premium
              const StartIcon = lessonLocked ? Lock : solved ? Refresh : Play
              const startLabel = lessonLocked ? 'Unlock with Premium' : solved ? 'Review' : 'Start'
              return (
                <Button
                  key={lesson.question.id}
                  type="button"
                  variant="outline"
                  aria-label={`Lesson ${lesson.lessonCode}: ${lesson.title}. ${startLabel}`}
                  className={`dl-lesson h-auto w-full flex-col items-start justify-start gap-2 whitespace-normal px-4 py-3 text-left font-normal ${solved ? 'solved' : ''} ${lessonLocked ? 'locked' : ''}`}
                  onClick={() => tryOpenQuestion(lesson.question.id, lesson.level)}
                >
                  <div className="dl-lesson-meta">
                    <span className="dl-lesson-code">{lesson.lessonCode}</span>
                    <span className="dl-lesson-tags flex items-center gap-1.5">
                      <DifficultyIcon level={lesson.level} />
                      {solved ? (
                        <span role="img" aria-label="Solved" className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                          <CheckCircle />
                          <span className="hidden sm:inline">Solved</span>
                        </span>
                      ) : null}
                    </span>
                  </div>
                  <h3>{lesson.title}</h3>
                  <span className="dl-start inline-flex items-center gap-1.5" role="img" aria-label={startLabel}>
                    <StartIcon />
                    <span className="hidden text-sm font-medium sm:inline">{startLabel}</span>
                  </span>
                </Button>
              )
            })}
          </div>
        )}

        {filtered.length > 0 ? (
          <nav className="dl-pagination" aria-label="Lesson pages">
            <label className="dl-page-size">
              <OptionSelect
                value={String(pageSize)}
                ariaLabel="Lessons per page"
                className="w-fit"
                onValueChange={(value) => {
                  void setSize(Number(value))
                  setPage(1)
                }}
                options={PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }))}
              />
            </label>
            <IconButton
              label="Previous"
              labelFrom="sm"
              icon={<NavArrowLeft />}
              variant="outline"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            />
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
            <IconButton
              label="Next"
              labelFrom="sm"
              icon={<NavArrowRight />}
              variant="outline"
              disabled={safePage >= pageCount}
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            />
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
