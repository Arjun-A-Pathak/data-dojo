import { useState } from 'react'
import { Button } from '@/components/ui/button'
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
        <h2>Your progress</h2>
        <p>
          {summary.solved === 0
            ? 'Start with the recommended question — one interview pattern at a time.'
            : summary.solved === summary.total
              ? 'Every question is solved. Review any of them to keep the patterns sharp.'
              : `${summary.total - summary.solved} left. Next up is queued below.`}
        </p>
      </header>

      <div className="progress-hero">
        <div className="progress-score">
          <strong>{summary.solved}</strong>
          <span>/ {summary.total} solved</span>
        </div>
        <div className="progress-bar" aria-hidden="true">
          <span style={{ width: `${summary.percent}%` }} />
        </div>
        <div className="progress-percent">{summary.percent}%</div>
      </div>

      {nextUp ? (
        <div className="progress-next">
          <p className="progress-next-label">Recommended next</p>
          <h3>
            Q{nextUp.number}. {nextUp.title}
          </h3>
          <Button type="button" size="sm" onClick={() => onOpenQuestion(nextUp.id)}>
            Continue this question
          </Button>
        </div>
      ) : null}

      <div className="progress-columns">
        <div>
          <h3>Solved ({solved.length})</h3>
          <ul className="progress-list">
            {solved.length === 0 ? (
              <li className="muted">None yet — run a matching query to land the first one.</li>
            ) : (
              solved.map((q) => (
                <li key={q.id}>
                  <Button type="button" variant="ghost" className="h-auto w-full justify-start" onClick={() => onOpenQuestion(q.id)}>
                    <span className="tag solved">Solved</span>
                    <span>
                      Q{q.number}. {q.title}
                    </span>
                  </Button>
                </li>
              ))
            )}
          </ul>
        </div>
        <div>
          <h3>Still open ({unsolved.length})</h3>
          <ul className="progress-list">
            {unsolved.length === 0 ? (
              <li className="muted">Nothing left in the bank.</li>
            ) : (
              unsolvedShown.map((q) => (
                <li key={q.id}>
                  <Button type="button" variant="ghost" className="h-auto w-full justify-start" onClick={() => onOpenQuestion(q.id)}>
                    <span className="tag open">Open</span>
                    <span>
                      Q{q.number}. {q.title}
                    </span>
                  </Button>
                </li>
              ))
            )}
          </ul>
          {unsolved.length > UNSOLVED_PREVIEW ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAllUnsolved((v) => !v)}
            >
              {showAllUnsolved
                ? 'Show fewer'
                : `Show remaining ${unsolved.length - UNSOLVED_PREVIEW}`}
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  )
}
