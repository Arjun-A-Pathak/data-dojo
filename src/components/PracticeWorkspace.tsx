import { useEffect, useMemo, useRef, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { OptionSelect } from '@/components/ui/option-select'
import type { Database } from 'sql.js'
import { seedSchemaSql } from '../data/seedSchema'
import { mergeQuestions } from '../data/questionBank'
import {
  addCustomQuestion,
  bulkUpsertCustomQuestions,
  deleteCustomQuestion,
  loadCustomQuestions,
  resolveStoreMode,
  updateCustomQuestion,
} from '../lib/customQuestions'
import {
  loadProgress,
  markSolved,
  markUnsolved,
  recordAttempt,
  type ProgressMap,
} from '../lib/progress'
import { celebrateCorrect } from '../lib/celebrate'
import { filterTableSnapshots, inferRelatedTables } from '../lib/relatedTables'
import { runSqlOnServer } from '../lib/sqlApi'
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
  resultsEqualQueries,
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
  const [customQuestions, setCustomQuestions] = useState<BankQuestion[]>([])
  const questions = useMemo(() => mergeQuestions(customQuestions), [customQuestions])
  const [questionId, setQuestionId] = useState(questions[0]?.id ?? 'q001')
  const [filter, setFilter] = useState('')
  const [progress, setProgress] = useState<ProgressMap>({})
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
  const [engineNote, setEngineNote] = useState<string | null>(null)
  const celebratedMatch = useRef(false)

  useEffect(() => {
    if (matchState === true && !celebratedMatch.current) {
      celebratedMatch.current = true
      celebrateCorrect()
    }
    if (matchState !== true) celebratedMatch.current = false
  }, [matchState])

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

  useEffect(() => {
    void (async () => {
      setProgress(await loadProgress(session.id, session.email))
      setCustomQuestions(await loadCustomQuestions())
    })()
  }, [session.id, session.email])

  async function bootDatabase(starter?: string) {
    setLoading(true)
    setError(null)
    setSteps([])
    setMatchState(null)
    setShowSolution(false)
    setEngineNote(null)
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
    // Fresh DB when switching questions — prevent mutation leakage
    void bootDatabase(question.starterSql)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionId])

  function refreshTables(database: Database) {
    setTables(getAllTableSnapshots(database))
  }

  function handleDialectChange(next: SqlDialect) {
    setDialect(next)
    saveDialect(next)
    setSteps([])
    setMatchState(null)
    setError(null)
  }

  async function runQueryAndExplain() {
    if (!db || !question) return
    setBusy(true)
    setError(null)
    try {
      const firstWord = sql.trim().split(/\s+/)[0]?.toUpperCase() ?? ''
      const isSelect = firstWord === 'SELECT' || firstWord === 'WITH'
      const runMode = mode === 'sandbox' ? 'sandbox' : 'challenge'

      const server = await runSqlOnServer({
        sql,
        solutionSql: mode === 'challenge' ? question.solutionSql : undefined,
        mode: runMode,
        dialect,
      })

      if (!server.error && (server.result || server.tables)) {
        setEngineNote(
          mode === 'sandbox'
            ? 'Each Run uses an isolated Postgres transaction; Reset reloads the shared seed.'
            : 'Ran on live PostgreSQL (isolated transaction)',
        )
        if (server.tables?.length) setTables(server.tables)
        if (!isSelect) {
          setSteps([])
          setMatchState(null)
          // Also apply locally for viz tables
          try {
            runStatements(db, adaptSqlForEngine(sql, dialect))
            refreshTables(db)
          } catch {
            /* ignore local ddl mismatch */
          }
          return
        }

        const actual = server.result ?? { columns: [], rows: [] }
        setMatchState(typeof server.match === 'boolean' ? server.match : null)
        const engineSql = adaptSqlForEngine(sql, dialect)
        const explained = explainQuerySteps(db, engineSql, actual)
        setSteps(explained.steps)
        setError(explained.error ?? null)
        if (mode === 'challenge') {
          setProgress(
            await recordAttempt(
              session.id,
              question.id,
              typeof server.match === 'boolean' ? server.match : null,
            ),
          )
        }
        return
      }

      if (server.error && server.code !== 'NO_DATABASE') {
        setError(server.error)
        setSteps([])
        return
      }

      // Local sql.js fallback
      setEngineNote('Using the offline practice engine — results still check against expected output.')
      const engineSql = adaptSqlForEngine(sql, dialect)
      if (!isSelect) {
        runStatements(db, engineSql)
        refreshTables(db)
        setSteps([])
        setMatchState(null)
        return
      }

      let matched: boolean | null = null
      if (mode === 'challenge') {
        try {
          const expected = runQuery(db, adaptSqlForEngine(question.solutionSql, dialect))
          const actual = runQuery(db, engineSql)
          matched = resultsEqualQueries(actual, expected, sql, question.solutionSql)
        } catch {
          matched = null
        }
      }
      const explained = explainQuerySteps(db, engineSql)
      setSteps(explained.steps)
      setError(explained.error ?? null)
      setMatchState(matched)
      if (mode === 'challenge') {
        setProgress(await recordAttempt(session.id, question.id, matched))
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

  async function handleAddQuestion(q: BankQuestion) {
    setCustomQuestions(await addCustomQuestion(q, session.id))
  }

  async function handleUpdateQuestion(q: BankQuestion) {
    setCustomQuestions(await updateCustomQuestion(q, session.id))
  }

  async function handleDeleteQuestion(id: string) {
    const next = await deleteCustomQuestion(id)
    setCustomQuestions(next)
    if (questionId === id && next.length === 0) {
      setQuestionId(questions[0]?.id ?? 'q001')
    }
  }

  async function handleBulkImport(qs: BankQuestion[]) {
    const summary = await bulkUpsertCustomQuestions(qs, session.id)
    setCustomQuestions(summary.questions)
    return summary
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
              <span>SQL style</span>
              <OptionSelect
                value={dialect}
                ariaLabel="SQL dialect"
                className="w-fit"
                onValueChange={(value) => handleDialectChange(value as SqlDialect)}
                options={[
                  { value: 'postgresql', label: dialectLabels.postgresql },
                  { value: 'mysql', label: dialectLabels.mysql },
                ]}
              />
            </label>
            {session.isAdmin ? <Badge variant="secondary">Admin</Badge> : null}
            <span className="user-chip">{session.name}</span>
            <Button type="button" variant="outline" onClick={onLogout}>
              Log out
            </Button>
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
              storeMode={resolveStoreMode()}
              onRefresh={() => {
                void loadCustomQuestions().then(setCustomQuestions)
              }}
              onAdd={handleAddQuestion}
              onUpdate={handleUpdateQuestion}
              onDelete={handleDeleteQuestion}
              onBulkImport={handleBulkImport}
            />
          ) : (
            <div className="error-banner">Admin access required.</div>
          )
        ) : null}

        {mode === 'challenge' || mode === 'sandbox' ? (
          loading ? (
            <div className="loading-state">Loading practice engine…</div>
          ) : (
            <>
              {engineNote ? <div className="muted" style={{ padding: '0 1rem' }}>{engineNote}</div> : null}
              <section className="panel raw-panel">
                <header className="section-head">
                  <h2>1. Raw data</h2>
                  <p>
                    {mode === 'challenge' && relatedTables.length
                      ? `Only tables needed for this question: ${relatedTables.join(', ')}.`
                      : mode === 'sandbox'
                        ? 'Each Run uses an isolated schema; Reset starts from the shared seed.'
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
                          rows={mode === 'challenge' ? table.rows : table.rows.slice(0, 8)}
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
                        ? 'Live engine is PostgreSQL. MySQL style is translated before run.'
                        : 'Sandbox DDL/DML runs in an isolated transaction that rolls back after each Run.'}
                    </p>
                  </div>
                  <div className="editor-actions">
                    {mode === 'challenge' ? (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowSolution((v) => !v)}
                        >
                          {showSolution ? 'Hide solution' : 'Show solution'}
                        </Button>
                        {progress[question.id]?.solved ? (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                              void markUnsolved(session.id, question.id).then(setProgress)
                            }
                          >
                            Mark unsolved
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                              void markSolved(session.id, question.id).then(setProgress)
                            }
                          >
                            Mark solved
                          </Button>
                        )}
                      </>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void bootDatabase(question.starterSql)}
                    >
                      Reset DB
                    </Button>
                    <Button
                      type="button"
                      onClick={() => void runQueryAndExplain()}
                      disabled={busy}
                    >
                      {busy ? 'Running…' : 'Run & explain'}
                    </Button>
                  </div>
                </header>

                {mode === 'challenge' ? (
                  <div className="status-row">
                    <Badge variant={progress[question.id]?.solved ? 'default' : 'outline'}>
                      {progress[question.id]?.solved ? 'Solved' : 'Not solved'}
                    </Badge>
                    <span className="muted">
                      Attempts: {progress[question.id]?.attempts ?? 0}
                    </span>
                    {matchState === true ? <Badge>Result matched</Badge> : null}
                    {matchState === false ? (
                      <Badge variant="destructive">Result not matched</Badge>
                    ) : null}
                    {matchState === null && steps.length > 0 ? (
                      <span className="muted">
                        Auto-check unavailable for this solution — mark solved manually when ready.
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

              <ExecutionSteps
                steps={steps}
                error={error}
                hasRun={matchState !== null || Boolean(error)}
              />
            </>
          )
        ) : null}
      </main>
    </div>
  )
}
