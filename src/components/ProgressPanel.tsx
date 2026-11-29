import type { BankQuestion } from '../types'
import type { ProgressMap } from '../lib/progress'
import { summarizeProgress } from '../lib/progress'

interface ProgressPanelProps {
  questions: BankQuestion[]
  progress: ProgressMap
  onOpenQuestion: (id: string) => void
}

export function ProgressPanel({ questions, progress, onOpenQuestion }: ProgressPanelProps) {
  const summary = summarizeProgress(progress, questions.length)
  const solved = questions.filter((q) => progress[q.id]?.solved)
  const unsolved = questions.filter((q) => !progress[q.id]?.solved)

  return (
    <section className="panel progress-panel">
      <header className="section-head">
        <h2>Your progress</h2>
        <p>Track which SQL questions you have solved.</p>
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

      <div className="progress-columns">
        <div>
          <h3>Solved ({solved.length})</h3>
          <ul className="progress-list">
            {solved.length === 0 ? (
              <li className="muted">No solved questions yet.</li>
            ) : (
              solved.map((q) => (
                <li key={q.id}>
                  <button type="button" onClick={() => onOpenQuestion(q.id)}>
                    <span className="tag solved">Solved</span>
                    <span>
                      Q{q.number}. {q.title}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
        <div>
          <h3>Not solved ({unsolved.length})</h3>
          <ul className="progress-list">
            {unsolved.map((q) => (
              <li key={q.id}>
                <button type="button" onClick={() => onOpenQuestion(q.id)}>
                  <span className="tag open">Open</span>
                  <span>
                    Q{q.number}. {q.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
