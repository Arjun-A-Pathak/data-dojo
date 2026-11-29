import { useEffect, useMemo, useState } from 'react'
import type { Database } from 'sql.js'
import { getLessonByQuestionId, curriculumLessons } from '../data/curriculum'
import { seedSchemaSql } from '../data/seedSchema'
import { solutionFor, starterFor, type SolveLanguage } from '../lib/codeTemplates'
import { runPracticeScript } from '../lib/dataframeRuntime'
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
  loadDialect,
  saveDialect,
  type SqlDialect,
} from '../lib/sqlDialect'
import {
  createDatabase,
  getAllTableSnapshots,
  resultsEqual,
  runQuery,
} from '../lib/sqlEngine'
import { explainQuerySteps } from '../lib/stepVisualizer'
import type { ExecutionStep, QueryResult, SessionUser, TableSnapshot } from '../types'
import { hasPremium, isLessonPremium } from '../lib/premium'
import { DataTable } from './DataTable'
import { ExecutionSteps } from './ExecutionSteps'
import { SiteHeader } from './SiteHeader'

interface LessonPracticeProps {
  session: SessionUser
  questionId: string
  onBack: () => void
  onLogout: () => void
  onChangeQuestion: (id: string) => void
}

export function LessonPractice({
  session,
  questionId,
  onBack,
  onLogout,
  onChangeQuestion,
}: LessonPracticeProps) {
  const lesson = getLessonByQuestionId(questionId) ?? curriculumLessons[0]
  const question = lesson.question

  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress(session.email))
  const [language, setLanguage] = useState<SolveLanguage>('sql')
  const [dialect, setDialect] = useState<SqlDialect>(() => loadDialect())
  const [code, setCode] = useState(() => starterFor(question, 'sql', loadDialect()))
  const [db, setDb] = useState<Database | null>(null)
  const [tables, setTables] = useState<TableSnapshot[]>([])
  const [expected, setExpected] = useState<QueryResult | null>(null)
  const [userOutput, setUserOutput] = useState<QueryResult | null>(null)
  const [steps, setSteps] = useState<ExecutionStep[]>([])
  const [error, setError] = useState<string | null>(null)
  const [matchState, setMatchState] = useState<boolean | null>(null)
  const [showSolution, setShowSolution] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const relatedTables = useMemo(() => inferRelatedTables(question), [question])
  const visibleTables = useMemo(
    () => filterTableSnapshots(tables, relatedTables),
    [tables, relatedTables],
  )

  const lessonIndex = curriculumLessons.findIndex((l) => l.question.id === question.id)
  const prev = lessonIndex > 0 ? curriculumLessons[lessonIndex - 1] : null
  const next =
    lessonIndex >= 0 && lessonIndex < curriculumLessons.length - 1
      ? curriculumLessons[lessonIndex + 1]
      : null

  useEffect(() => {
    let cancelled = false
    async function boot() {
      setLoading(true)
      setError(null)
      setUserOutput(null)
      setMatchState(null)
      setShowSolution(false)
      setSteps([])
      try {
        const database = await createDatabase(seedSchemaSql)
        if (cancelled) return
        setDb(database)
        const snaps = getAllTableSnapshots(database)
        setTables(snaps)
        try {
          const adapted = adaptSqlForEngine(question.solutionSql, dialect)
          setExpected(runQuery(database, adapted))
        } catch {
          setExpected(null)
        }
        setCode(starterFor(question, language, dialect))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load database')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id])

  useEffect(() => {
    setCode(starterFor(question, language, dialect))
    setShowSolution(false)
    setUserOutput(null)
    setMatchState(null)
    setSteps([])
    setError(null)
  }, [language, dialect, question])

  function handleDialectChange(nextDialect: SqlDialect) {
    setDialect(nextDialect)
    saveDialect(nextDialect)
  }

  function run() {
    if (!db) return
    setBusy(true)
    setError(null)
    setUserOutput(null)
    setMatchState(null)
    try {
      let actual: QueryResult
      if (language === 'sql') {
        const engineSql = adaptSqlForEngine(code, dialect)
        actual = runQuery(db, engineSql)
        const explained = explainQuerySteps(db, engineSql)
        setSteps(explained.steps)
        if (explained.error) setError(explained.error)
      } else {
        actual = runPracticeScript(code, visibleTables, language)
        setSteps([])
      }

      setUserOutput(actual)

      let matched: boolean | null = null
      if (expected) {
        matched = resultsEqual(actual, expected.columns, expected.rows)
      } else {
        try {
          const exp = runQuery(db, adaptSqlForEngine(question.solutionSql, dialect))
          setExpected(exp)
          matched = resultsEqual(actual, exp.columns, exp.rows)
        } catch {
          matched = null
        }
      }
      setMatchState(matched)
      setProgress(recordAttempt(session.email, question.id, matched))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Execution failed')
      setSteps([])
    } finally {
      setBusy(false)
    }
  }

  const solved = Boolean(progress[question.id]?.solved)

  const premium = hasPremium(session.email) || session.isAdmin
  if (isLessonPremium(lesson.level) && !premium) {
    return (
      <div className="dl-shell">
        <SiteHeader
          session={session}
          isPremium={false}
          active="learn"
          onLearn={onBack}
          onPremium={onBack}
          onLogout={onLogout}
        />
        <div className="dl-main">
          <div className="warn-banner">
            This lesson requires Premium. Go back and unlock Premium to continue.
          </div>
          <button type="button" className="dl-cta" onClick={onBack}>
            Back to lessons
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="dl-shell lesson-shell">
      <SiteHeader
        session={session}
        isPremium={premium}
        active="learn"
        onLearn={onBack}
        onPractice={onBack}
        onPremium={() => undefined}
        onLogout={onLogout}
      />
      <div className="lesson-subbar">
        <button type="button" className="dl-ghost" onClick={onBack}>
          ← All lessons
        </button>
        <div className="dl-lesson-pill">
          Lesson {lesson.lessonCode} · {question.difficulty}
        </div>
        <label className="dialect-picker">
          <span>SQL dialect</span>
          <select
            value={dialect}
            onChange={(e) => handleDialectChange(e.target.value as SqlDialect)}
          >
            <option value="postgresql">{dialectLabels.postgresql}</option>
            <option value="mysql">{dialectLabels.mysql}</option>
          </select>
        </label>
      </div>

      <div className="lesson-layout">
        <aside className="lesson-side">
          <p className="dl-kicker">Question</p>
          <h1>
            {question.title} <span className="dl-emoji">{lesson.emoji}</span>
          </h1>
          <p className="lesson-prompt">{question.prompt}</p>

          <div className={`lesson-status ${solved ? 'ok' : ''}`}>
            {solved ? 'Solved' : 'Not solved yet'}
          </div>

          <section className="lesson-block">
            <h2>Input tables</h2>
            {loading ? (
              <p className="muted">Loading…</p>
            ) : (
              visibleTables.map((table) => (
                <div key={table.name} className="lesson-table">
                  <div className="nested-title">
                    {table.name} ({table.rows.length})
                  </div>
                  <DataTable columns={table.columns} rows={table.rows} compact />
                </div>
              ))
            )}
          </section>

          <section className="lesson-block expected-block">
            <h2>Expected output</h2>
            <p className="muted">Your result should match this table.</p>
            {expected ? (
              <DataTable columns={expected.columns} rows={expected.rows} compact />
            ) : (
              <p className="muted">
                Expected output unavailable for this dialect feature — use Show
                solution and Mark solved when ready.
              </p>
            )}
          </section>

          <div className="lesson-nav-btns">
            <button
              type="button"
              className="dl-ghost"
              disabled={!prev}
              onClick={() => prev && onChangeQuestion(prev.question.id)}
            >
              ← Prev
            </button>
            <button
              type="button"
              className="dl-cta small"
              disabled={!next}
              onClick={() => next && onChangeQuestion(next.question.id)}
            >
              Next →
            </button>
          </div>
        </aside>

        <main className="lesson-main">
          <div className="lang-tabs">
            {(['sql', 'pandas', 'pyspark'] as SolveLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                className={language === lang ? 'active' : ''}
                onClick={() => setLanguage(lang)}
              >
                {lang === 'sql' ? 'SQL' : lang === 'pandas' ? 'Pandas' : 'PySpark'}
              </button>
            ))}
          </div>

          <div className="editor-toolbar">
            <button type="button" className="ghost-btn" onClick={() => setShowSolution((v) => !v)}>
              {showSolution ? 'Hide solution' : 'Show solution'}
            </button>
            {solved ? (
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setProgress(markUnsolved(session.email, question.id))}
              >
                Mark unsolved
              </button>
            ) : (
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setProgress(markSolved(session.email, question.id))}
              >
                Mark solved
              </button>
            )}
            <button type="button" className="primary-btn" onClick={run} disabled={busy || loading}>
              {busy ? 'Running…' : 'Run'}
            </button>
          </div>

          <textarea
            className="sql-editor lesson-editor"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            aria-label={`${language} editor`}
          />

          {showSolution ? (
            <div className="solution-box">
              <h3>
                Reference solution (
                {language === 'sql' ? dialectLabels[dialect] : language})
              </h3>
              <pre className="mini-sql">{solutionFor(question, language, dialect)}</pre>
              {question.explanation ? <p>{question.explanation}</p> : null}
            </div>
          ) : null}

          {error ? <div className="error-banner">{error}</div> : null}
          {matchState === true ? (
            <div className="success-banner">Correct — matches expected output</div>
          ) : null}
          {matchState === false ? (
            <div className="warn-banner">Ran, but does not match expected output yet</div>
          ) : null}

          {userOutput ? (
            <section className="lesson-block">
              <h2>Your output</h2>
              <DataTable columns={userOutput.columns} rows={userOutput.rows} />
            </section>
          ) : null}

          {language === 'sql' ? (
            <ExecutionSteps steps={steps} error={null} matchState={null} />
          ) : (
            <p className="muted lang-hint">
              Pandas / PySpark run on a lightweight practice runtime. Assign your
              final frame to <code>result</code>. Output is checked against the SQL
              expected table.
            </p>
          )}
        </main>
      </div>
    </div>
  )
}
