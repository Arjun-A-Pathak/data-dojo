import { useEffect, useMemo, useRef, useState } from 'react'
import { useQueryState } from 'nuqs'
import {
  Check,
  CheckCircle,
  Circle,
  Cloud,
  Code,
  Database as DatabaseIcon,
  Eye,
  EyeClosed,
  LightBulb,
  Lock,
  NavArrowLeft,
  NavArrowRight,
  FastArrowRight,
  Page,
  Play,
  Refresh,
  Terminal,
  Undo,
  WarningCircle,
  WarningTriangle,
} from 'iconoir-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { IconButton } from '@/components/ui/icon-button'
import { OptionSelect } from '@/components/ui/option-select'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { DifficultyIcon } from './DifficultyIcon'
import type { Database } from 'sql.js'
import { buildCurriculum } from '../data/curriculum'
import { seedSchemaSql } from '../data/seedSchema'
import { solutionFor, starterFor, type SolveLanguage } from '../lib/codeTemplates'
import { getPyodideRuntime, runPythonPractice } from '../lib/dataframeRuntime'
import { datasetsToSql, listDatasetsForQuestion } from '../lib/datasets'
import {
  loadProgress,
  markSolved,
  markUnsolved,
  recordAttempt,
  type ProgressMap,
} from '../lib/progress'
import { filterTableSnapshots, inferRelatedTables } from '../lib/relatedTables'
import { bootstrapSqlSession, runSqlOnServer } from '../lib/sqlApi'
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
  resultsEqualQueries,
  runQuery,
} from '../lib/sqlEngine'
import {
  ENGINE_DOWN,
  ENGINE_SIGN_IN,
  EXPECTED_MISSING,
  LIVE_RUN,
  LIVE_TABLES,
  MATCH_OK,
  MISMATCH,
  OFFLINE_RUN,
  OFFLINE_TABLES,
  PANDAS_HINT,
  PANDAS_LIVE,
  PANDAS_OFFLINE,
  PYSPARK_HINT,
  PYSPARK_LIVE,
  PYSPARK_OFFLINE,
} from '../lib/learnerCopy'
import { celebrateCorrect } from '../lib/celebrate'
import { isLessonPremium } from '../lib/premium'
import { urlLang } from '../lib/urlState'
import { explainQuerySteps } from '../lib/stepVisualizer'
import type { BankQuestion, ExecutionStep, QueryResult, SessionUser, TableSnapshot } from '../types'
import { DataTable } from './DataTable'
import { ExecutionSteps } from './ExecutionSteps'
import { SiteHeader } from './SiteHeader'

interface LessonPracticeProps {
  session: SessionUser
  questionId: string
  customQuestions?: BankQuestion[]
  onBack: () => void
  onOpenProgress?: () => void
  onOpenAdmin?: () => void
  onPremium?: () => void
  onLogout: () => void
  onChangeQuestion: (id: string) => void
  onProgressChange?: (progress: ProgressMap) => void
}

export function LessonPractice({
  session,
  questionId,
  customQuestions = [],
  onBack,
  onOpenProgress,
  onOpenAdmin,
  onPremium,
  onLogout,
  onChangeQuestion,
  onProgressChange,
}: LessonPracticeProps) {
  const { lessons } = useMemo(() => buildCurriculum(customQuestions), [customQuestions])
  const lesson = lessons.find((l) => l.question.id === questionId) ?? lessons[0]
  const question = lesson.question

  const [progress, setProgress] = useState<ProgressMap>({})
  const [language, setLanguage] = useQueryState('lang', urlLang)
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
  const [engineNote, setEngineNote] = useState<string | null>(null)
  const [datasetTables, setDatasetTables] = useState<string[]>([])
  const celebratedMatch = useRef(false)

  useEffect(() => {
    if (matchState === true && !celebratedMatch.current) {
      celebratedMatch.current = true
      celebrateCorrect()
    }
    if (matchState !== true) celebratedMatch.current = false
  }, [matchState])

  const relatedTables = useMemo(() => {
    const inferred = inferRelatedTables(question)
    if (!datasetTables.length) return inferred
    return [...new Set([...datasetTables, ...inferred])]
  }, [question, datasetTables])
  const visibleTables = useMemo(
    () => filterTableSnapshots(tables, relatedTables),
    [tables, relatedTables],
  )

  const lessonIndex = lessons.findIndex((l) => l.question.id === question.id)
  const prev = lessonIndex > 0 ? lessons[lessonIndex - 1] : null
  const next =
    lessonIndex >= 0 && lessonIndex < lessons.length - 1 ? lessons[lessonIndex + 1] : null

  const premium = session.isPremium || session.isAdmin

  useEffect(() => {
    void loadProgress(session.id, session.email).then(setProgress)
  }, [session.id, session.email])

  useEffect(() => {
    let cancelled = false
    async function boot() {
      setLoading(true)
      setError(null)
      setUserOutput(null)
      setMatchState(null)
      setShowSolution(false)
      setSteps([])
      setExpected(null)
      setEngineNote(null)
      setDb(null)
      try {
        const datasets = await listDatasetsForQuestion(question.id)
        const datasetSql = datasetsToSql(datasets)
        setDatasetTables(datasets.map((d) => d.tableName))
        setCode(starterFor(question, language, dialect))

        // Prefer Postgres backend for tables + expected output
        const boot = await bootstrapSqlSession({
          dialect,
          solutionSql: question.solutionSql,
          extraSetupSql: datasetSql || undefined,
        })
        if (cancelled) return

        if (boot.tables?.length && !boot.error) {
          setTables(boot.tables)
          if (boot.expected) setExpected(boot.expected)
          setEngineNote(LIVE_TABLES)
          // Optional local copy for step visualizer only
          try {
            const setupSql = datasetSql
              ? `${seedSchemaSql}\n${datasetSql}`
              : seedSchemaSql
            setDb(await createDatabase(setupSql))
          } catch {
            /* step viz optional */
          }
          return
        }

        // Fallback: in-browser sql.js (API down or DATABASE_URL broken)
        const setupSql = datasetSql ? `${seedSchemaSql}\n${datasetSql}` : seedSchemaSql
        const database = await createDatabase(setupSql)
        if (cancelled) return
        setDb(database)
        setTables(getAllTableSnapshots(database))
        try {
          const adapted = adaptSqlForEngine(question.solutionSql, dialect)
          setExpected(runQuery(database, adapted))
        } catch {
          setExpected(null)
        }
        setEngineNote(
          boot.code === 'DB_AUTH' ? ENGINE_SIGN_IN : OFFLINE_TABLES,
        )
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

  useEffect(() => {
    if (language !== 'sql') {
      void getPyodideRuntime().catch(() => undefined)
    }
  }, [language])

  function handleDialectChange(nextDialect: SqlDialect) {
    setDialect(nextDialect)
    saveDialect(nextDialect)
  }

  async function applyProgress(next: ProgressMap) {
    setProgress(next)
    onProgressChange?.(next)
  }

  async function run() {
    setBusy(true)
    setError(null)
    setUserOutput(null)
    setMatchState(null)
    try {
      let actual: QueryResult
      if (language === 'sql') {
        const datasets = await listDatasetsForQuestion(question.id)
        const extraSetupSql = datasetsToSql(datasets) || undefined
        const server = await runSqlOnServer({
          sql: code,
          solutionSql: question.solutionSql,
          mode: 'challenge',
          dialect,
          extraSetupSql,
        })

        if (server.result && !server.error) {
          actual = server.result
          if (server.expected) setExpected(server.expected)
          setMatchState(typeof server.match === 'boolean' ? server.match : null)
          setEngineNote(LIVE_RUN)
          if (db) {
            const engineSql = adaptSqlForEngine(code, dialect)
            const explained = explainQuerySteps(db, engineSql, actual)
            setSteps(explained.steps)
            if (explained.error) setError(explained.error)
          } else {
            setSteps([])
          }
          await applyProgress(
            await recordAttempt(
              session.id,
              question.id,
              typeof server.match === 'boolean' ? server.match : null,
            ),
          )
          setUserOutput(actual)
          return
        }

        if (
          server.error &&
          server.code !== 'NO_DATABASE' &&
          server.code !== 'DB_AUTH' &&
          server.code !== 'DB_NETWORK'
        ) {
          setError(server.error)
          setSteps([])
          return
        }

        if (!db) {
          setError(server.code === 'DB_AUTH' ? ENGINE_SIGN_IN : ENGINE_DOWN)
          setSteps([])
          return
        }

        // Local fallback
        const engineSql = adaptSqlForEngine(code, dialect)
        actual = runQuery(db, engineSql)
        const explained = explainQuerySteps(db, engineSql, actual)
        setSteps(explained.steps)
        if (explained.error) setError(explained.error)
        setEngineNote(server.code === 'DB_AUTH' ? ENGINE_SIGN_IN : OFFLINE_RUN)

        let matched: boolean | null = null
        if (expected) {
          matched = resultsEqualQueries(actual, expected, code, question.solutionSql)
        } else {
          try {
            const exp = runQuery(db, adaptSqlForEngine(question.solutionSql, dialect))
            setExpected(exp)
            matched = resultsEqualQueries(actual, exp, code, question.solutionSql)
          } catch {
            matched = null
          }
        }
        setMatchState(matched)
        await applyProgress(await recordAttempt(session.id, question.id, matched))
      } else {
        setEngineNote(language === 'pandas' ? PANDAS_HINT : PYSPARK_HINT)
        const pyOut = await runPythonPractice(code, visibleTables, language)
        actual = pyOut.result
        setSteps([])
        setEngineNote(
          pyOut.engine === 'server-pandas'
            ? language === 'pandas'
              ? PANDAS_LIVE
              : PYSPARK_LIVE
            : language === 'pandas'
              ? PANDAS_OFFLINE
              : PYSPARK_OFFLINE,
        )
        let matched: boolean | null = null
        if (expected) {
          matched = resultsEqualQueries(actual, expected, code, question.solutionSql)
        }
        setMatchState(matched)
        await applyProgress(await recordAttempt(session.id, question.id, matched))
      }

      setUserOutput(actual)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Execution failed')
      setSteps([])
    } finally {
      setBusy(false)
    }
  }

  const runRef = useRef(run)
  runRef.current = run

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key !== 'Enter') return
      event.preventDefault()
      void runRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const solved = Boolean(progress[question.id]?.solved)
  const nextUnsolved =
    lessons.find((l, i) => i > lessonIndex && !progress[l.question.id]?.solved) ??
    lessons.find((l) => !progress[l.question.id]?.solved)
  const jumpTarget =
    nextUnsolved && nextUnsolved.question.id !== question.id ? nextUnsolved : next
  const canMarkSolved =
    matchState === true || (expected === null && userOutput !== null && !loading)
  const shortcut = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
    ? '⌘↵'
    : 'Ctrl+Enter'

  if (isLessonPremium(lesson.level) && !premium) {
    return (
      <div className="dl-shell">
        <SiteHeader
          session={session}
          isPremium={false}
          active="learn"
          onLearn={onBack}
          onProgress={onOpenProgress}
          onAdmin={onOpenAdmin}
          onPremium={onPremium ?? onBack}
          onLogout={onLogout}
        />
        <div className="dl-main">
          <Alert>
            <Lock />
            <AlertDescription>Premium lesson</AlertDescription>
          </Alert>
          <div className="lesson-nav-btns">
            <IconButton
              label="Back to lessons"
              labelFrom="sm"
              icon={<NavArrowLeft />}
              variant="outline"
              onClick={onBack}
            />
            {onPremium ? (
              <IconButton
                label="Unlock Premium"
                labelFrom="sm"
                icon={<Lock />}
                variant="default"
                onClick={onPremium}
              />
            ) : null}
          </div>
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
        onProgress={onOpenProgress}
        onAdmin={onOpenAdmin}
        onPremium={onPremium ?? onBack}
        onLogout={onLogout}
      />
      <div className="lesson-subbar">
        <IconButton
          label="All lessons"
          labelFrom="md"
          icon={<NavArrowLeft />}
          variant="outline"
          onClick={onBack}
        />
        <div className="dl-lesson-pill flex items-center gap-2">
          <span aria-label={`Lesson ${lesson.lessonCode}`}>{lesson.lessonCode}</span>
          <DifficultyIcon level={question.difficulty} />
        </div>
        <div className="lesson-subbar-controls">
          <label className="dialect-picker">
            <Code aria-hidden="true" />
            <OptionSelect
              value={language}
              ariaLabel="Practice language"
              className="w-fit"
              onValueChange={(value) => void setLanguage(value as SolveLanguage)}
              options={[
                { value: 'sql', label: 'SQL' },
                { value: 'pandas', label: 'Pandas' },
                { value: 'pyspark', label: 'PySpark' },
              ]}
            />
          </label>
          {language === 'sql' ? (
            <label className="dialect-picker">
              <DatabaseIcon aria-hidden="true" />
              <OptionSelect
                value={dialect}
                ariaLabel="SQL style"
                className="w-fit"
                onValueChange={(value) => handleDialectChange(value as SqlDialect)}
                options={[
                  { value: 'postgresql', label: dialectLabels.postgresql },
                  { value: 'mysql', label: dialectLabels.mysql },
                ]}
              />
            </label>
          ) : null}
        </div>
      </div>

      <div className="lesson-layout">
        <aside className="lesson-side">
          <h1>{question.title}</h1>
          <p className="lesson-prompt">{question.prompt}</p>

          <div className="flex items-center gap-2">
            <div
              className={`lesson-status ${solved ? 'ok' : ''} inline-flex items-center`}
              role="status"
              aria-label={solved ? 'Solved' : 'Not solved yet'}
            >
              {solved ? <CheckCircle /> : <Circle />}
            </div>
            {engineNote ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span
                    role="img"
                    aria-label={engineNote}
                    className="inline-flex text-muted-foreground"
                  >
                    <Cloud />
                  </span>
                </TooltipTrigger>
                <TooltipContent>{engineNote}</TooltipContent>
              </Tooltip>
            ) : null}
          </div>

          <section className="lesson-block">
            <h2 className="flex items-center gap-2">
              <DatabaseIcon aria-hidden="true" />
              <span className="sr-only">Input tables</span>
            </h2>
            {loading ? (
              <p className="muted" role="status">
                <Refresh className="animate-spin" aria-label="Loading" />
              </p>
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
            <h2 className="flex items-center gap-2">
              <Page aria-hidden="true" />
              <span className="sr-only">Expected output</span>
            </h2>
            {loading ? (
              <p className="muted" role="status">
                <Refresh className="animate-spin" aria-label="Loading" />
              </p>
            ) : expected ? (
              <DataTable columns={expected.columns} rows={expected.rows} compact />
            ) : (
              <p className="muted">{EXPECTED_MISSING}</p>
            )}
          </section>

          <div className="lesson-nav-btns">
            <IconButton
              label="Previous lesson"
              text="Previous"
              labelFrom="sm"
              icon={<NavArrowLeft />}
              variant="outline"
              disabled={!prev}
              onClick={() => prev && onChangeQuestion(prev.question.id)}
            />
            <IconButton
              label={jumpTarget && jumpTarget !== next ? 'Next unsolved lesson' : 'Next lesson'}
              text={jumpTarget && jumpTarget !== next ? 'Next unsolved' : 'Next'}
              labelFrom="sm"
              icon={jumpTarget && jumpTarget !== next ? <FastArrowRight /> : <NavArrowRight />}
              variant="default"
              disabled={!jumpTarget}
              onClick={() => jumpTarget && onChangeQuestion(jumpTarget.question.id)}
            />
          </div>
        </aside>

        <main className="lesson-main">
          {language === 'pandas' ? (
            <Alert>
              <AlertDescription>{PANDAS_HINT}</AlertDescription>
            </Alert>
          ) : null}
          {language === 'pyspark' ? (
            <Alert>
              <AlertDescription>{PYSPARK_HINT}</AlertDescription>
            </Alert>
          ) : null}

          <div className="editor-toolbar">
            <IconButton
              label={showSolution ? 'Hide solution' : 'Show solution'}
              labelFrom="sm"
              icon={showSolution ? <EyeClosed /> : <Eye />}
              variant="outline"
              aria-pressed={showSolution}
              onClick={() => setShowSolution((v) => !v)}
            />
            {solved ? (
              <IconButton
                label="Mark unsolved"
                labelFrom="sm"
                icon={<Undo />}
                variant="outline"
                onClick={() =>
                  void markUnsolved(session.id, question.id).then(applyProgress)
                }
              />
            ) : (
              <IconButton
                label={
                  canMarkSolved
                    ? 'Mark solved'
                    : 'Mark solved (run a matching query first)'
                }
                text="Mark solved"
                labelFrom="sm"
                icon={<Check />}
                variant="outline"
                disabled={!canMarkSolved}
                onClick={() =>
                  void markSolved(session.id, question.id).then(applyProgress)
                }
              />
            )}
            <IconButton
              label={busy ? 'Running' : `Run (${shortcut})`}
              text={busy ? 'Running' : 'Run'}
              labelFrom="sm"
              icon={busy ? <Refresh className="animate-spin" /> : <Play />}
              variant="default"
              onClick={() => void run()}
              disabled={busy || loading}
              aria-keyshortcuts="Meta+Enter Control+Enter"
            />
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
              <h3 className="flex items-center gap-2">
                <LightBulb aria-hidden="true" />
                <span className="sr-only">Reference solution</span>
                {language === 'sql' ? dialectLabels[dialect] : language}
              </h3>
              <pre className="mini-sql">{solutionFor(question, language, dialect)}</pre>
              {question.explanation ? <p>{question.explanation}</p> : null}
            </div>
          ) : null}

          {error ? (
            <div className="error-banner flex items-center gap-2" role="alert">
              <WarningCircle className="shrink-0" />
              {error}
            </div>
          ) : null}
          {matchState === true ? (
            <div
              className="success-banner flex items-center gap-2"
              role="status"
              aria-label={MATCH_OK}
              title={MATCH_OK}
            >
              <CheckCircle />
            </div>
          ) : null}
          {matchState === false ? (
            <div
              className="warn-banner flex items-center gap-2"
              role="status"
              aria-label={MISMATCH}
              title={MISMATCH}
            >
              <WarningTriangle />
            </div>
          ) : null}

          {userOutput ? (
            <section className="lesson-block">
              <h2 className="flex items-center gap-2">
                <Terminal aria-hidden="true" />
                <span className="sr-only">Your output</span>
              </h2>
              <DataTable columns={userOutput.columns} rows={userOutput.rows} />
            </section>
          ) : null}

          {language === 'sql' ? (
            <ExecutionSteps
              steps={steps}
              hasRun={Boolean(userOutput) || Boolean(error) || matchState !== null}
            />
          ) : null}
        </main>
      </div>
    </div>
  )
}
