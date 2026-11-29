import type { ExecutionStep } from '../types'
import { DataTable } from './DataTable'
import { summarizeWherePass } from '../lib/stepVisualizer'

interface ExecutionStepsProps {
  steps: ExecutionStep[]
  hasRun?: boolean
  error?: string | null
}

export function ExecutionSteps({ steps, hasRun = false, error }: ExecutionStepsProps) {
  const methodSteps = steps.filter(
    (step) =>
      step.id === 'join' ||
      step.id === 'where' ||
      step.id === 'group' ||
      step.kind === 'where' ||
      (step.kind === 'table' &&
        (step.title.includes('JOIN') ||
          step.title.includes('Aggregation') ||
          step.title.includes('GROUP'))),
  )

  return (
    <section className="steps-panel">
      <header className="section-head">
        <h2>How the engine thought</h2>
        <p>JOIN, WHERE, and aggregations — the steps interviewers care about.</p>
      </header>

      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}

      {!error && methodSteps.length === 0 ? (
        <div className="empty-table">
          {hasRun
            ? 'This run didn’t use JOIN, WHERE, or aggregation, so there’s no engine trace. Those steps appear here when the query uses them.'
            : 'Run a query to see how the engine processes JOIN, WHERE, and aggregations.'}
        </div>
      ) : null}

      <div className="steps-list">
        {methodSteps.map((step, index) => (
          <article
            key={step.id}
            className={`step-card step-${step.kind}`}
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <div className="step-label">
              <span className="step-index">{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h3>{step.title}</h3>
                <p className="step-desc">{step.description}</p>
              </div>
            </div>

            {step.kind === 'table' && (
              <>
                {step.sql ? <pre className="mini-sql">{step.sql}</pre> : null}
                <DataTable columns={step.result.columns} rows={step.result.rows} compact />
              </>
            )}

            {step.kind === 'where' && (
              <>
                <div className="condition-chip">WHERE {step.condition}</div>
                <p className="muted">{summarizeWherePass(step.evaluation)}</p>
                <DataTable
                  columns={step.evaluation.columns}
                  rows={step.evaluation.rows.map((r) => r.values)}
                  highlightPassColumn
                  compact
                />
                <div className="nested-block">
                  <div className="nested-title">Rows kept after WHERE</div>
                  <DataTable columns={step.kept.columns} rows={step.kept.rows} compact />
                </div>
              </>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
