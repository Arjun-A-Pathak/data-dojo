import { schemaLinesForTables, schemaOverview } from '../data/seedSchema'
import type { AppMode, BankQuestion } from '../types'
import type { ProgressMap } from '../lib/progress'
import { summarizeProgress } from '../lib/progress'

interface QuestionPanelProps {
  mode: AppMode
  question: BankQuestion
  questions: BankQuestion[]
  progress: ProgressMap
  isAdmin: boolean
  filter: string
  relatedTables?: string[]
  onFilterChange: (value: string) => void
  onSelectQuestion: (id: string) => void
  onModeChange: (mode: AppMode) => void
}

export function QuestionPanel({
  mode,
  question,
  questions,
  progress,
  isAdmin,
  filter,
  relatedTables = [],
  onFilterChange,
  onSelectQuestion,
  onModeChange,
}: QuestionPanelProps) {
  const summary = summarizeProgress(progress, questions.length)
  const solved = Boolean(progress[question.id]?.solved)
  const filtered = questions.filter((q) => {
    const hay = `${q.number} ${q.title} ${q.topic} ${q.tags.join(' ')}`.toLowerCase()
    return hay.includes(filter.trim().toLowerCase())
  })

  return (
    <aside className="question-panel">
      <div className="brand-block">
        <div className="brand-mark">DD</div>
        <div>
          <div className="brand-name">DataDojo</div>
          <div className="brand-tag">See SQL execute</div>
        </div>
      </div>

      <div className="mode-switch multi">
        <button
          type="button"
          className={mode === 'challenge' ? 'active' : ''}
          onClick={() => onModeChange('challenge')}
        >
          Questions
        </button>
        <button
          type="button"
          className={mode === 'progress' ? 'active' : ''}
          onClick={() => onModeChange('progress')}
        >
          Progress
        </button>
        <button
          type="button"
          className={mode === 'sandbox' ? 'active' : ''}
          onClick={() => onModeChange('sandbox')}
        >
          Sandbox
        </button>
        {isAdmin ? (
          <button
            type="button"
            className={mode === 'admin' ? 'active' : ''}
            onClick={() => onModeChange('admin')}
          >
            Admin
          </button>
        ) : null}
      </div>

      <div className="side-progress-card">
        <div className="side-progress-top">
          <span>Progress</span>
          <strong>
            {summary.solved}/{summary.total}
          </strong>
        </div>
        <div className="progress-bar compact" aria-hidden="true">
          <span style={{ width: `${summary.percent}%` }} />
        </div>
      </div>

      {mode === 'challenge' || mode === 'progress' ? (
        <>
          <label className="field-label" htmlFor="question-search">
            Search questions
          </label>
          <input
            id="question-search"
            className="side-search"
            value={filter}
            onChange={(e) => onFilterChange(e.target.value)}
            placeholder="e.g. join, window, salary"
          />

          <label className="field-label" htmlFor="question-select">
            Question bank ({questions.length})
          </label>
          <select
            id="question-select"
            value={question.id}
            onChange={(e) => onSelectQuestion(e.target.value)}
            size={10}
            className="question-list-select"
          >
            {filtered.map((item) => {
              const done = progress[item.id]?.solved
              return (
                <option key={item.id} value={item.id}>
                  {done ? '✓ ' : '○ '}Q{item.number}. {item.title}
                </option>
              )
            })}
          </select>

          <div className="meta-row">
            <span className="pill">{question.difficulty}</span>
            <span className="pill quiet">{question.topic}</span>
            <span className={`pill ${solved ? 'solved' : 'open'}`}>
              {solved ? 'Solved' : 'Not solved'}
            </span>
          </div>

          <section className="side-section">
            <h2>What to solve</h2>
            <p>{question.prompt}</p>
          </section>

          <section className="side-section">
            <h2>Input</h2>
            <p>
              {relatedTables.length
                ? `Use only these table(s) for this question: ${relatedTables.join(', ')}.`
                : question.inputNote}
            </p>
            <ul className="schema-list">
              {schemaLinesForTables(relatedTables).map((line) => (
                <li key={line}>
                  <code>{line}</code>
                </li>
              ))}
            </ul>
          </section>

          <section className="side-section">
            <h2>Expected output</h2>
            <p>{question.expectedOutputNote}</p>
          </section>
        </>
      ) : null}

      {mode === 'sandbox' ? (
        <>
          <section className="side-section">
            <h2>Sandbox mode</h2>
            <p>
              Practice against the shared tables, or create your own with
              <code> CREATE TABLE</code> / <code>INSERT</code>.
            </p>
          </section>
          <section className="side-section tip">
            <h2>Shared tables</h2>
            <ul className="schema-list">
              {schemaOverview.map((line) => (
                <li key={line}>
                  <code>{line}</code>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}

      {mode === 'admin' ? (
        <section className="side-section tip">
          <h2>Admin access</h2>
          <p>
            You can publish new questions. Learners will see them in the shared
            question bank on this browser profile.
          </p>
        </section>
      ) : null}
    </aside>
  )
}
