import { useEffect, useMemo, useState } from 'react'
import type { Database } from 'sql.js'
import { seedSchemaSql } from '../data/seedSchema'
import { mergeQuestions } from '../data/questionBank'
import {
  addCustomQuestion,
  deleteCustomQuestion,
  loadCustomQuestions,
} from '../lib/customQuestions'
import {
  loadProgress,
  markSolved,
  markUnsolved,
  recordAttempt,
  type ProgressMap,
} from '../lib/progress'
import { filterTableSnapshots, inferRelatedTables } from '../lib/relatedTables'
import {
  adaptSqlForEngine,
  dialectLabels,
  formatSolutionForDialect,
  loadDialect,
  saveDialect,
  type SqlDialect,
} from '../lib/sqlDialect'
import {
  createDatabase,
  getAllTableSnapshots,
  resultsEqual,
  runQuery,
  runStatements,
} from '../lib/sqlEngine'
import { explainQuerySteps } from '../lib/stepVisualizer'
import type {
  AppMode,
  BankQuestion,
  ExecutionStep,
  SessionUser,
  TableSnapshot,
} from '../types'
import { AdminPanel } from './AdminPanel'
import { DataTable } from './DataTable'
import { ExecutionSteps } from './ExecutionSteps'
import { ProgressPanel } from './ProgressPanel'
import { QuestionPanel } from './QuestionPanel'

interface PracticeWorkspaceProps {
  session: SessionUser
  onLogout: () => void
}

export function PracticeWorkspace({ session, onLogout }: PracticeWorkspaceProps) {
  const [mode, setMode] = useState<AppMode>('challenge')
  const [customQuestions, setCustomQuestions] = useState(() => loadCustomQuestions())
  const questions = useMemo(() => mergeQuestions(customQuestions), [customQuestions])
  const [questionId, setQuestionId] = useState(questions[0]?.id ?? 'q001')
  const [filter, setFilter] = useState('')
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress(session.email))
  const [db, setDb] = useState<Database | null>(null)
  const [sql, setSql] = useState('-- Write your SQL solution here\n')
  const [tables, setTables] = useState<TableSnapshot[]>([])
  const [steps, setSteps] = useState<ExecutionStep[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [showSolution, setShowSolution] = useState(false)
  const [matchState, setMatchState] = useState<boolean | null>(null)
  const [dialect, setDialect] = useState<SqlDialect>(() => loadDialect())

  const question = useMemo(
    () => questions.find((q) => q.id === questionId) ?? questions[0],
    [questions, questionId],
  )

  const relatedTables = useMemo(() => {
    if (!question || mode === 'sandbox') return []
    return inferRelatedTables(question)
  }, [question, mode])

  const visibleTables = useMemo(() => {
    if (mode === 'sandbox' || !relatedTables.length) return tables
    return filterTableSnapshots(tables, relatedTables)
  }, [mode, tables, relatedTables])

  async function bootDatabase(starter?: string) {
    setLoading(true)
    setError(null)
    setSteps([])
    setMatchState(null)
    setShowSolution(false)
    try {
      const database = await createDatabase(seedSchemaSql)
      setDb(database)
      setTables(getAllTableSnapshots(database))
      setSql(starter ?? question?.starterSql ?? '-- Write your SQL solution here\n')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load database')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void bootDatabase(question?.starterSql)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!question) return
    setSql(question.starterSql)
    setSteps([])
    setError(null)
    setMatchState(null)
    setShowSolution(false)
  }, [questionId, question])

  function refreshTables(database: Database) {
    setTables(getAllTableSnapshots(database))
  }

  function compareToSolution(database: Database, userSql: string): boolean | null {
    if (!question) return null
    if (question.expectedColumns && question.expectedRows) {
      try {
        const actual = runQuery(database, userSql)
        return resultsEqual(actual, question.expectedColumns, question.expectedRows)
      } catch {
        return false
      }
    }
    try {
      const expectedSql = adaptSqlForEngine(question.solutionSql, dialect)
      const actualSql = adaptSqlForEngine(userSql, dialect)
      const expected = runQuery(database, expectedSql)
      const actual = runQuery(database, actualSql)
      return resultsEqual(actual, expected.columns, expected.rows)
    } catch {
      return null
    }
  }

  function handleDialectChange(next: SqlDialect) {
    setDialect(next)
    saveDialect(next)
    setSteps([])
    setMatchState(null)
    setError(null)
  }

  function runQueryAndExplain() {
    if (!db || !question) return
    setBusy(true)
    setError(null)
    try {
      const engineSql = adaptSqlForEngine(sql, dialect)
      const firstWord = engineSql.trim().split(/\s+/)[0]?.toUpperCase() ?? ''
      const isSelect = firstWord === 'SELECT' || firstWord === 'WITH'

      if (!isSelect) {
        runStatements(db, engineSql)
        refreshTables(db)
        setSteps([])
        setMatchState(null)
        return
      }

      const matched = mode === 'challenge' ? compareToSolution(db, sql) : null
      const explained = explainQuerySteps(db, engineSql)
      setSteps(explained.steps)
      setError(explained.error ?? null)
      setMatchState(matched)
      if (mode === 'challenge') {
        setProgress(recordAttempt(session.email, question.id, matched))
      }
      refreshTables(db)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Execution failed')
      setSteps([])
    } finally {
      setBusy(false)
    }
  }

  function handleSelectQuestion(id: string) {
    setQuestionId(id)
    setMode('challenge')
  }

  function handleAddQuestion(q: BankQuestion) {
    const next = addCustomQuestion(q)
    setCustomQuestions(next)
  }

  function handleDeleteQuestion(id: string) {
    const next = deleteCustomQuestion(id)
    setCustomQuestions(next)
    if (questionId === id && next.length === 0) {
      setQuestionId(questions[0]?.id ?? 'q001')
    }
  }

  if (!question) {
    return <div className="loading-state">No questions loaded.</div>
  }

  return (
    <div className="app-shell">
      <QuestionPanel
        mode={mode}
        question={question}
        questions={questions}
        progress={progress}
        isAdmin={session.isAdmin}
        filter={filter}
        relatedTables={relatedTables}
        onFilterChange={setFilter}
        onSelectQuestion={handleSelectQuestion}
        onModeChange={setMode}
      />

      <main className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">
              {mode === 'challenge'
                ? `Q${question.number} · ${question.topic}`
                : mode === 'progress'
                  ? 'Progress'
                  : mode === 'admin'
                    ? 'Admin'
                    : 'Sandbox'}
            </p>
            <h1>
              {mode === 'challenge'
                ? question.title
                : mode === 'progress'
                  ? 'Your learning progress'
                  : mode === 'admin'
                    ? 'Manage questions'
                    : 'Create tables & practice'}
            </h1>
          </div>
          <div className="topbar-actions">
            <label className="dialect-picker">
              <span>Database</span>
              <select
                value={dialect}
                onChange={(e) => handleDialectChange(e.target.value as SqlDialect)}
                aria-label="SQL dialect"
              >
                <option value="postgresql">{dialectLabels.postgresql}</option>
                <option value="mysql">{dialectLabels.mysql}</option>
              </select>
            </label>
            {session.isAdmin ? <span className="admin-chip">Admin</span> : null}
            <span className="user-chip">{session.name}</span>
            <button type="button" className="ghost-btn" onClick={onLogout}>
              Log out
            </button>
          </div>
        </header>

        {mode === 'progress' ? (
          <ProgressPanel
            questions={questions}
            progress={progress}
            onOpenQuestion={handleSelectQuestion}
          />
        ) : null}

        {mode === 'admin' ? (
          session.isAdmin ? (
            <AdminPanel
              customQuestions={customQuestions}
              onAdd={handleAddQuestion}
              onDelete={handleDeleteQuestion}
            />
          ) : (
            <div className="error-banner">Admin access required.</div>
          )
        ) : null}

        {mode === 'challenge' || mode === 'sandbox' ? (
          loading ? (
            <div className="loading-state">Loading SQLite engine…</div>
          ) : (
            <>
              <section className="panel raw-panel">
                <header className="section-head">
                  <h2>1. Raw data</h2>
                  <p>
                    {mode === 'challenge' && relatedTables.length
                      ? `Only tables needed for this question: ${relatedTables.join(', ')}.`
                      : 'Shared tables from the SQL practice bank.'}
                  </p>
                </header>
                <div className="raw-grid scrollable">
                  {visibleTables.length === 0 ? (
                    <div className="empty-table">No related tables found for this question.</div>
                  ) : (
                    visibleTables.map((table) => (
                      <div key={table.name} className="raw-card">
                        <div className="nested-title">
                          {table.name}{' '}
                          <span className="muted">({table.rows.length} rows)</span>
                        </div>
                        <DataTable
                          columns={table.columns}
                          rows={
                            mode === 'challenge'
                              ? table.rows
                              : table.rows.slice(0, 8)
                          }
                          compact
                        />
                        {mode !== 'challenge' && table.rows.length > 8 ? (
                          <p className="muted tiny">Showing first 8 rows</p>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="panel editor-panel">
                <header className="section-head row">
                  <div>
                    <h2>2. Write SQL ({dialectLabels[dialect]})</h2>
                    <p>
                      {mode === 'challenge'
                        ? `Write ${dialectLabels[dialect]}-style SQL. Run to see JOIN / WHERE / aggregation methods.`
                        : `Write ${dialectLabels[dialect]}-style SQL against the shared tables.`}
                    </p>
                  </div>
                  <div className="editor-actions">
                    {mode === 'challenge' ? (
                      <>
                        <button
                          type="button"
                          className="ghost-btn"
                          onClick={() => setShowSolution((v) => !v)}
                        >
                          {showSolution ? 'Hide solution' : 'Show solution'}
                        </button>
                        {progress[question.id]?.solved ? (
                          <button
                            type="button"
                            className="ghost-btn"
                            onClick={() =>
                              setProgress(markUnsolved(session.email, question.id))
                            }
                          >
                            Mark unsolved
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="ghost-btn"
                            onClick={() =>
                              setProgress(markSolved(session.email, question.id))
                            }
                          >
                            Mark solved
                          </button>
                        )}
                      </>
                    ) : null}
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => void bootDatabase(question.starterSql)}
                    >
                      Reset DB
                    </button>
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={runQueryAndExplain}
                      disabled={busy}
                    >
                      {busy ? 'Running…' : 'Run & explain'}
                    </button>
                  </div>
                </header>

                {mode === 'challenge' ? (
                  <div className="status-row">
                    <span className={`tag ${progress[question.id]?.solved ? 'solved' : 'open'}`}>
                      {progress[question.id]?.solved ? 'Solved' : 'Not solved'}
                    </span>
                    <span className="muted">
                      Attempts: {progress[question.id]?.attempts ?? 0}
                    </span>
                    {matchState === true ? (
                      <span className="tag solved">Result matched</span>
                    ) : null}
                    {matchState === false ? (
                      <span className="tag open">Result not matched</span>
                    ) : null}
                    {matchState === null && steps.length > 0 ? (
                      <span className="muted">
                        Auto-check unavailable for this PostgreSQL-only solution — mark solved
                        manually when ready.
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <textarea
                  className="sql-editor"
                  value={sql}
                  onChange={(e) => setSql(e.target.value)}
                  spellCheck={false}
                  aria-label="SQL editor"
                />

                {showSolution ? (
                  <div className="solution-box">
                    <h3>Reference solution ({dialectLabels[dialect]})</h3>
                    <pre className="mini-sql">
                      {formatSolutionForDialect(question.solutionSql, dialect)}
                    </pre>
                    {question.explanation ? <p>{question.explanation}</p> : null}
                  </div>
                ) : null}
              </section>

              <ExecutionSteps steps={steps} error={error} matchState={matchState} />
            </>
          )
        ) : null}
      </main>
    </div>
  )
}
