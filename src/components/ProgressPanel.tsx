import { useState } from 'react'
import { CheckCircle, Circle, NavArrowDown, NavArrowUp, Play, StatsReport } from 'iconoir-react'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import type { BankQuestion } from '../types'
import type { ProgressMap } from '../lib/progress'
import { summarizeProgress } from '../lib/progress'

const UNSOLVED_PREVIEW = 5

interface ProgressPanelProps {
  questions: BankQuestion[]
  progress: ProgressMap
  onOpenQuestion: (id: string) => void
}

export function ProgressPanel({ questions, progress, onOpenQuestion }: ProgressPanelProps) {
  const summary = summarizeProgress(progress, questions.length)
  const solved = questions.filter((q) => progress[q.id]?.solved)
  const unsolved = questions.filter((q) => !progress[q.id]?.solved)
  const nextUp = unsolved[0]
  const [showAllUnsolved, setShowAllUnsolved] = useState(false)
  const unsolvedShown = showAllUnsolved ? unsolved : unsolved.slice(0, UNSOLVED_PREVIEW)

  return (
    <section className="panel progress-panel">
      <header className="section-head">
        <h2 className="flex items-center gap-2">
          <StatsReport aria-hidden="true" />
          <span className="hidden sm:inline">Your progress</span>
          <span className="sr-only sm:hidden">Your progress</span>
        </h2>
      </header>

      <div className="progress-hero">
        <div className="progress-score" aria-label={`${summary.solved} of ${summary.total} solved`}>
          <strong>{summary.solved}</strong>
          <span>/ {summary.total}</span>
        </div>
        <div className="progress-bar" aria-hidden="true">
          <span style={{ width: `${summary.percent}%` }} />
        </div>
        <div className="progress-percent">{summary.percent}%</div>
      </div>

      {nextUp ? (
        <div className="progress-next">
          <h3>
            Q{nextUp.number}. {nextUp.title}
          </h3>
          <IconButton
            label="Continue this question"
            text="Continue"
            labelFrom="sm"
            icon={<Play />}
            variant="default"
            onClick={() => onOpenQuestion(nextUp.id)}
          />
        </div>
      ) : null}

      <div className="progress-columns">
        <div>
          <h3 className="flex items-center gap-2" aria-label={`Solved (${solved.length})`}>
            <CheckCircle className="text-emerald-600" aria-hidden="true" />
            <span className="hidden sm:inline">Solved</span> {solved.length}
          </h3>
          <ul className="progress-list">
            {solved.map((q) => (
              <li key={q.id}>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto w-full justify-start"
                  onClick={() => onOpenQuestion(q.id)}
                >
                  <CheckCircle className="text-emerald-600" aria-label="Solved" />
                  <span>
                    Q{q.number}. {q.title}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="flex items-center gap-2" aria-label={`Still open (${unsolved.length})`}>
            <Circle className="text-muted-foreground" aria-hidden="true" />
            <span className="hidden sm:inline">Open</span> {unsolved.length}
          </h3>
          <ul className="progress-list">
            {unsolvedShown.map((q) => (
              <li key={q.id}>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto w-full justify-start"
                  onClick={() => onOpenQuestion(q.id)}
                >
                  <Circle className="text-muted-foreground" aria-label="Open" />
                  <span>
                    Q{q.number}. {q.title}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
          {unsolved.length > UNSOLVED_PREVIEW ? (
            <IconButton
              label={
                showAllUnsolved
                  ? 'Show fewer'
                  : `Show remaining ${unsolved.length - UNSOLVED_PREVIEW}`
              }
              text={showAllUnsolved ? 'Show fewer' : 'Show more'}
              labelFrom="sm"
              icon={showAllUnsolved ? <NavArrowUp /> : <NavArrowDown />}
              variant="outline"
              aria-expanded={showAllUnsolved}
              onClick={() => setShowAllUnsolved((v) => !v)}
            />
          ) : null}
        </div>
      </div>
    </section>
  )
}
