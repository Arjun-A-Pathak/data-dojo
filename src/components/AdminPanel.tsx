import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useQueryStates } from 'nuqs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Cloud,
  Database,
  EditPencil,
  HardDrive,
  NavArrowLeft,
  NavArrowRight,
  Plus,
  Refresh,
  Settings,
  StatsReport,
  Table,
  Trash,
  Upload,
  Download,
  BookStack,
} from 'iconoir-react'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { DifficultyIcon } from '@/components/DifficultyIcon'
import { Input } from '@/components/ui/input'
import { OptionSelect } from '@/components/ui/option-select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  resolveStoreMode,
  summarizeQuestions,
  type QuestionStoreMode,
} from '../lib/customQuestions'
import {
  SAMPLE_DATA_CSV,
  assignDatasetToQuestion,
  catalogReusableDatasets,
  deleteDataset,
  listAllDatasets,
  listDatasetsForQuestion,
  parseDataCsv,
  sanitizeTableName,
  upsertDataset,
  type CsvTablePreview,
  type QuestionDataset,
} from '../lib/datasets'
import { downloadText } from '../lib/questionImport'
import { inferRelatedTables, KNOWN_TABLES } from '../lib/relatedTables'
import { isSupabaseConfigured } from '../lib/supabaseClient'
import type { BankQuestion } from '../types'
import {
  PAGE_SIZES,
  resolvePageSize,
  urlAdminTab,
  urlDatasetId,
  urlDifficulty,
  urlPage,
  urlPageSize,
  urlSearch,
  type AdminTab,
} from '../lib/urlState'

interface AdminPanelProps {
  customQuestions: BankQuestion[]
  storeMode?: QuestionStoreMode
  loading?: boolean
  userId?: string
  onRefresh: () => void
  onAdd: (question: BankQuestion) => Promise<void>
  onUpdate: (question: BankQuestion) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onBulkImport: (questions: BankQuestion[]) => Promise<{
    inserted: number
    updated: number
    failed: number
    errors: string[]
    questions?: BankQuestion[]
  }>
}

const emptyForm = {
  number: 200,
  title: '',
  prompt: '',
  difficulty: 'Intermediate' as BankQuestion['difficulty'],
  topic: 'Custom',
  tags: 'custom',
  solutionSql: 'SELECT 1;',
  starterSql: '-- Write your SQL solution here\n',
  explanation: '',
  inputNote: 'Use the tables from this question’s dataset.',
  expectedOutputNote: 'Match the expected business logic for this question.',
}

function nextNumber(custom: BankQuestion[]): number {
  const maxCustom = custom.reduce((m, q) => Math.max(m, q.number), 0)
  return Math.max(maxCustom, 199) + 1
}

export function AdminPanel({
  customQuestions,
  storeMode,
  loading,
  userId,
  onRefresh,
  onAdd,
  onUpdate,
  onDelete,
  onBulkImport,
}: AdminPanelProps) {
  const mode = storeMode ?? resolveStoreMode()
  const [
    { tab, q: query, difficulty: diffFilter, page, size, qid: datasetQuestionId },
    setAdminUrl,
  ] = useQueryStates(
    {
      tab: urlAdminTab,
      q: urlSearch,
      difficulty: urlDifficulty,
      page: urlPage,
      size: urlPageSize,
      qid: urlDatasetId,
    },
    { history: 'push' },
  )
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    number: nextNumber(customQuestions),
  }))
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function setTab(next: AdminTab) {
    void setAdminUrl({ tab: next })
  }

  function setDatasetQuestionId(id: string) {
    void setAdminUrl({ qid: id })
  }
  const [tableName, setTableName] = useState('employees')
  const [csvPreview, setCsvPreview] = useState<CsvTablePreview | null>(null)
  const [csvFileName, setCsvFileName] = useState<string | null>(null)
  const [questionDatasets, setQuestionDatasets] = useState<QuestionDataset[]>([])
  const [allDatasets, setAllDatasets] = useState<QuestionDataset[]>([])
  const [systemTables, setSystemTables] = useState<string[]>([])
  const [reuseKey, setReuseKey] = useState('')

  const customSummary = useMemo(() => summarizeQuestions(customQuestions), [customQuestions])
  const datasetCountByQuestion = useMemo(() => {
    const map = new Map<string, number>()
    for (const d of allDatasets) {
      map.set(d.questionId, (map.get(d.questionId) ?? 0) + 1)
    }
    return map
  }, [allDatasets])
  const reusableOptions = useMemo(
    () => catalogReusableDatasets(allDatasets, datasetQuestionId || undefined),
    [allDatasets, datasetQuestionId],
  )
  const selectedQuestion = useMemo(
    () => customQuestions.find((q) => q.id === datasetQuestionId) ?? null,
    [customQuestions, datasetQuestionId],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return customQuestions.filter((item) => {
      if (diffFilter !== 'All' && item.difficulty !== diffFilter) return false
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        String(item.number).includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [customQuestions, query, diffFilter])

  const pageSize = resolvePageSize(size)
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(Math.max(1, page), pageCount)
  const pageStart = (currentPage - 1) * pageSize
  const paged = filtered.slice(pageStart, pageStart + pageSize)
  const rangeFrom = filtered.length === 0 ? 0 : pageStart + 1
  const rangeTo = Math.min(pageStart + pageSize, filtered.length)

  const unsavedTableCount = useMemo(
    () =>
      customQuestions.filter(
        (q) => !q.relatedTables?.length && inferRelatedTables(q).length > 0,
      ).length,
    [customQuestions],
  )

  useEffect(() => {
    void listAllDatasets().then(setAllDatasets).catch(console.warn)
  }, [customQuestions.length])

  useEffect(() => {
    if (!datasetQuestionId) {
      setQuestionDatasets([])
      setSystemTables([])
      return
    }
    void listDatasetsForQuestion(datasetQuestionId).then(setQuestionDatasets).catch(console.warn)
    const q = customQuestions.find((item) => item.id === datasetQuestionId)
    setSystemTables(q ? inferRelatedTables(q) : [])
    setReuseKey('')
  }, [datasetQuestionId, customQuestions])

  useEffect(() => {
    if (tab === 'dataset' && !datasetQuestionId && customQuestions[0]) {
      void setAdminUrl({ qid: customQuestions[0].id })
    }
  }, [tab, customQuestions, datasetQuestionId, setAdminUrl])

  useEffect(() => {
    if (page !== currentPage) {
      void setAdminUrl({ page: currentPage })
    }
  }, [page, currentPage, setAdminUrl])

  function resetForm(number?: number) {
    setForm({ ...emptyForm, number: number ?? nextNumber(customQuestions) })
    setEditingId(null)
  }

  function startEdit(q: BankQuestion) {
    setEditingId(q.id)
    setForm({
      number: q.number,
      title: q.title,
      prompt: q.prompt,
      difficulty: q.difficulty,
      topic: q.topic,
      tags: q.tags.join(', '),
      solutionSql: q.solutionSql,
      starterSql: q.starterSql,
      explanation: q.explanation,
      inputNote: q.inputNote,
      expectedOutputNote: q.expectedOutputNote,
    })
    setSystemTables(inferRelatedTables(q))
    setTab('add')
    setError(null)
    setOk(null)
  }

  function openDatasetFor(questionId: string) {
    void setAdminUrl({ qid: questionId, tab: 'dataset' })
    setError(null)
    setOk(null)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setOk(null)
    setBusy(true)
    try {
      if (!form.title.trim() || !form.solutionSql.trim()) {
        throw new Error('Title and solution SQL are required')
      }
      const id = editingId ?? `custom-${form.number}`
      const question: BankQuestion = {
        id,
        number: Number(form.number),
        title: form.title.trim(),
        prompt: form.prompt.trim() || form.title.trim(),
        explanation: form.explanation.trim(),
        solutionSql: form.solutionSql.trim(),
        starterSql: form.starterSql.trim() || '-- Write your SQL solution here\n',
        difficulty: form.difficulty,
        topic: form.topic.trim() || 'Custom',
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        inputNote: form.inputNote.trim(),
        expectedOutputNote: form.expectedOutputNote.trim(),
        relatedTables:
          editingId != null
            ? (customQuestions.find((q) => q.id === editingId)?.relatedTables ?? [])
            : [],
        custom: true,
      }
      if (editingId) {
        await onUpdate(question)
        setOk(`Updated ${id}`)
      } else {
        await onAdd(question)
        setOk(`Published ${id}. Next: reuse system tables or attach a dataset.`)
        setDatasetQuestionId(id)
      }
      resetForm(Number(form.number) + 1)
      if (!editingId) setTab('dataset')
      else setTab('problems')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save question')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm(`Delete ${id}? Its datasets will be removed too.`)) return
    setBusy(true)
    setError(null)
    try {
      await onDelete(id)
      if (editingId === id) resetForm()
      if (datasetQuestionId === id) setDatasetQuestionId('')
      setAllDatasets(await listAllDatasets())
      setOk(`Deleted ${id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    } finally {
      setBusy(false)
    }
  }

  async function saveDetectedTables() {
    const payload: BankQuestion[] = []
    for (const q of customQuestions) {
      if (q.relatedTables?.length) continue
      const tables = inferRelatedTables(q)
      if (tables.length) payload.push({ ...q, relatedTables: tables })
    }
    if (!payload.length) {
      setOk('Every question already has saved table assignments.')
      return
    }
    setBusy(true)
    setError(null)
    setOk(null)
    try {
      const summary = await onBulkImport(payload)
      setOk(
        `Saved table assignments for ${summary.updated + summary.inserted} question${
          summary.updated + summary.inserted === 1 ? '' : 's'
        }.`,
      )
      onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save table assignments')
    } finally {
      setBusy(false)
    }
  }

  async function restoreFromSeedFile() {
    if (
      !window.confirm(
        'Restore questions from public/seed_questions.json into the database? Existing ids will be updated.',
      )
    ) {
      return
    }
    setBusy(true)
    setError(null)
    setOk(null)
    try {
      const res = await fetch('/seed_questions.json')
      if (!res.ok) throw new Error('Could not load /seed_questions.json')
      const payload = (await res.json()) as BankQuestion[]
      if (!Array.isArray(payload) || payload.length === 0) {
        throw new Error('Seed file is empty')
      }
      const summary = await onBulkImport(payload.map((q) => ({ ...q, custom: true })))
      setOk(
        `Seed restore: ${summary.inserted} new, ${summary.updated} updated` +
          (summary.failed ? `, ${summary.failed} failed` : ''),
      )
      setTab('problems')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore seed')
    } finally {
      setBusy(false)
    }
  }

  async function handleCsvFile(file: File) {
    setError(null)
    setOk(null)
    const text = await file.text()
    const suggested = sanitizeTableName(tableName || file.name)
    const preview = parseDataCsv(text, suggested)
    setCsvFileName(file.name)
    setCsvPreview(preview)
    setTableName(preview.tableName)
    if (preview.issues.length) {
      setError(preview.issues.join(' · '))
    }
  }

  async function saveDataset() {
    if (!datasetQuestionId) {
      setError('Pick a question first')
      return
    }
    if (!csvPreview || !csvPreview.columns.length) {
      setError('Upload a CSV first')
      return
    }
    setBusy(true)
    setError(null)
    setOk(null)
    try {
      const next = await upsertDataset(
        {
          questionId: datasetQuestionId,
          tableName: tableName || csvPreview.tableName,
          columns: csvPreview.columns,
          rows: csvPreview.rows,
        },
        userId,
      )
      setQuestionDatasets(next)
      setAllDatasets(await listAllDatasets())
      setOk(`Saved table "${sanitizeTableName(tableName || csvPreview.tableName)}" for ${datasetQuestionId}`)
      setCsvPreview(null)
      setCsvFileName(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save dataset')
    } finally {
      setBusy(false)
    }
  }

  async function removeDataset(ds: QuestionDataset) {
    if (!window.confirm(`Delete table "${ds.tableName}" from this question?`)) return
    setBusy(true)
    try {
      const next = await deleteDataset(ds.id, ds.questionId)
      setQuestionDatasets(next)
      setAllDatasets(await listAllDatasets())
      setOk(`Removed ${ds.tableName}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    } finally {
      setBusy(false)
    }
  }

  function toggleSystemTable(name: string) {
    setSystemTables((prev) =>
      prev.includes(name) ? prev.filter((t) => t !== name) : [...prev, name],
    )
  }

  async function saveSystemTables() {
    if (!selectedQuestion) {
      setError('Pick a question first')
      return
    }
    setBusy(true)
    setError(null)
    setOk(null)
    try {
      await onUpdate({
        ...selectedQuestion,
        relatedTables: [...systemTables].sort(),
        inputNote:
          systemTables.length > 0
            ? `Uses shared tables: ${[...systemTables].sort().join(', ')}.`
            : selectedQuestion.inputNote,
      })
      setOk(
        systemTables.length
          ? `Assigned system tables: ${systemTables.join(', ')}`
          : 'Cleared system table assignments',
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save system tables')
    } finally {
      setBusy(false)
    }
  }

  async function reuseExistingDataset() {
    if (!datasetQuestionId) {
      setError('Pick a question first')
      return
    }
    const option = reusableOptions.find((o) => o.key === reuseKey)
    if (!option) {
      setError('Pick an existing dataset to reuse')
      return
    }
    setBusy(true)
    setError(null)
    setOk(null)
    try {
      const next = await assignDatasetToQuestion(option.source, datasetQuestionId, userId)
      setQuestionDatasets(next)
      setAllDatasets(await listAllDatasets())
      setOk(`Assigned existing table "${option.source.tableName}" to this question`)
      setReuseKey('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign dataset')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel admin-panel admin-shell">
      <header className="section-head admin-head">
        <div>
          <h2 className="flex items-center gap-2">
            <Settings aria-hidden="true" />
            Admin
          </h2>
        </div>
        <div className="admin-head-meta">
          <span
            className={`admin-store-pill ${mode === 'cloud' ? 'cloud' : 'local'} inline-flex items-center gap-1.5`}
            title={mode === 'cloud' ? 'Store: Supabase DB' : 'Store: this browser (local)'}
            aria-label={mode === 'cloud' ? 'Store: Supabase DB' : 'Store: this browser (local)'}
          >
            {mode === 'cloud' ? <Cloud /> : <HardDrive />}
            {mode === 'cloud' ? 'Cloud' : 'Local'}
          </span>
          <IconButton
            label="Refresh"
            labelFrom="md"
            icon={<Refresh className={loading ? 'animate-spin' : undefined} />}
            variant="outline"
            onClick={onRefresh}
            disabled={loading || busy}
          />
        </div>
      </header>

      {!isSupabaseConfigured() ? (
        <Alert>
          <AlertDescription>
            Supabase env vars are not set yet. Questions and datasets save locally until cloud is
            configured. Run migrations <code>004_question_datasets.sql</code> and{' '}
            <code>005_related_tables.sql</code> when you move to cloud.
          </AlertDescription>
        </Alert>
      ) : null}

      <Tabs value={tab} onValueChange={(value) => setTab(value as typeof tab)}>
        <TabsList className="h-auto w-full flex-wrap justify-start">
          {(
            [
              ['overview', 'Overview', 'Overview', StatsReport],
              ['problems', `Problems (${customQuestions.length})`, 'Problems', BookStack],
              ['add', editingId ? 'Edit question' : 'Add question', editingId ? 'Edit' : 'Add', editingId ? EditPencil : Plus],
              ['dataset', 'Assign dataset', 'Datasets', Database],
            ] as const
          ).map(([id, label, short, TabIcon]) => (
            <TabsTrigger key={id} value={id} aria-label={label} title={label}>
              <TabIcon aria-hidden="true" />
              <span className="hidden sm:inline">{short}</span>
              {id === 'problems' ? customQuestions.length : null}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {ok ? (
        <Alert>
          <AlertDescription>{ok}</AlertDescription>
        </Alert>
      ) : null}
      {loading ? <p className="muted">Loading…</p> : null}

      {tab === 'overview' ? (
        <div className="admin-overview">
          <div className="admin-stat-grid">
            <article className="admin-stat">
              <span className="admin-stat-label">Questions in DB</span>
              <strong>{customSummary.total}</strong>
              <p className="muted">Loaded from Supabase / local store</p>
            </article>
            <article className="admin-stat">
              <span className="admin-stat-label">Intermediate</span>
              <strong>{customSummary.byDifficulty.Intermediate}</strong>
              <p className="muted">Difficulty split</p>
            </article>
            <article className="admin-stat">
              <span className="admin-stat-label">Dataset tables</span>
              <strong>{allDatasets.length}</strong>
              <p className="muted">CSV tables linked to questions</p>
            </article>
            <article className="admin-stat">
              <span className="admin-stat-label">Beginner</span>
              <strong>{customSummary.byDifficulty.Beginner}</strong>
            </article>
            <article className="admin-stat">
              <span className="admin-stat-label">Advanced</span>
              <strong>{customSummary.byDifficulty.Advanced}</strong>
            </article>
          </div>

          <div className="admin-overview-grid">
            <div>
              <h3>Workflow</h3>
              <ol className="admin-workflow">
                <li>
                  <strong>Add question</strong> — title, prompt, solution SQL
                </li>
                <li>
                  <strong>Add dataset (CSV)</strong> — upload each input table for that question
                </li>
                <li>Learners practice against those tables</li>
              </ol>
            </div>
            <div>
              <h3>Quick actions</h3>
              <div className="admin-quick-actions">
                <Button type="button" onClick={() => setTab('add')}>
                  Add question
                </Button>
                <Button type="button" variant="outline" onClick={() => setTab('dataset')}>
                  Add dataset (CSV)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy || loading}
                  onClick={() => void restoreFromSeedFile()}
                >
                  Restore seed JSON to DB
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {tab === 'problems' ? (
        <div className="admin-problems">
          {unsavedTableCount > 0 ? (
            <div className="admin-data-banner" role="status">
              <p>
                {unsavedTableCount} question{unsavedTableCount === 1 ? '' : 's'} already use shared
                tables in their solution SQL, but nothing is saved in Data yet.
              </p>
              <Button type="button" disabled={busy} onClick={() => void saveDetectedTables()}>
                Save detected tables
              </Button>
            </div>
          ) : null}
          <div className="admin-toolbar">
            <label className="admin-search-label">
              <span className="sr-only">Search problems</span>
              <Input
                type="search"
                placeholder="Search id, title, topic, tags…"
                value={query}
                onChange={(e) => {
                  void setAdminUrl({ q: e.target.value, page: 1 })
                }}
              />
            </label>
            <OptionSelect
              value={diffFilter}
              ariaLabel="Filter by difficulty"
              className="w-fit"
              onValueChange={(value) => {
                void setAdminUrl({
                  difficulty: value as typeof diffFilter,
                  page: 1,
                })
              }}
              options={[
                { value: 'All', label: 'All difficulties' },
                { value: 'Beginner', label: 'Beginner' },
                { value: 'Intermediate', label: 'Intermediate' },
                { value: 'Advanced', label: 'Advanced' },
              ]}
            />
          </div>

          {filtered.length === 0 ? (
            <p className="muted">No managed problems yet. Add a question, then attach tables.</p>
          ) : (
            <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <colgroup>
                  <col className="admin-col-num" />
                  <col className="admin-col-title" />
                  <col className="admin-col-diff" />
                  <col className="admin-col-tables" />
                  <col className="admin-col-actions" />
                </colgroup>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Title</th>
                    <th>Difficulty</th>
                    <th>Tables</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((q) => {
                    const tables = inferRelatedTables(q)
                    const csvCount = datasetCountByQuestion.get(q.id) ?? 0
                    const needsTables = tables.length === 0 && csvCount === 0
                    return (
                      <tr key={`${q.id}-${q.number}`}>
                        <td className="admin-num">{q.number}</td>
                        <td>
                          <div className="admin-title-cell">
                            <strong>{q.title}</strong>
                            <span className="muted">{q.id}</span>
                          </div>
                        </td>
                        <td>
                          <DifficultyIcon level={q.difficulty} />
                        </td>
                        <td>
                          {needsTables ? (
                            <span className="admin-data-missing">Needs tables</span>
                          ) : (
                            <div className="admin-data-cell">
                              {tables.map((name) => (
                                <code key={name} className="admin-table-tag">
                                  {name}
                                </code>
                              ))}
                              {csvCount > 0 ? (
                                <span className="admin-csv-tag">
                                  {csvCount} CSV
                                </span>
                              ) : null}
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="admin-row-actions">
                            <IconButton
                              label={needsTables ? 'Assign tables' : 'Tables'}
                              labelFrom="xl"
                              icon={<Table />}
                              variant={needsTables ? 'default' : 'outline'}
                              onClick={() => openDatasetFor(q.id)}
                            />
                            <IconButton
                              label="Edit"
                              labelFrom="xl"
                              icon={<EditPencil />}
                              variant="outline"
                              onClick={() => startEdit(q)}
                            />
                            <IconButton
                              label="Delete"
                              labelFrom="xl"
                              icon={<Trash />}
                              variant="destructive"
                              disabled={busy}
                              onClick={() => void handleDelete(q.id)}
                            />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <nav className="admin-pager" aria-label="Problems pages">
              <div className="admin-pager-meta">
                <p className="admin-pager-status">
                  {rangeFrom}–{rangeTo} of {filtered.length}
                </p>
                <label className="admin-page-size">
                  <OptionSelect
                    value={String(pageSize)}
                    ariaLabel="Rows per page"
                    className="w-fit"
                    onValueChange={(value) => {
                      void setAdminUrl({
                        size: Number(value),
                        page: 1,
                      })
                    }}
                    options={PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }))}
                  />
                </label>
              </div>
              <div className="admin-pager-btns">
                <IconButton
                  label="Previous page"
                  text="Previous"
                  labelFrom="sm"
                  icon={<NavArrowLeft />}
                  variant="outline"
                  disabled={currentPage <= 1}
                  onClick={() => void setAdminUrl({ page: currentPage - 1 })}
                />
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                  <Button
                    key={n}
                    type="button"
                    variant={n === currentPage ? 'default' : 'outline'}
                    size="icon-sm"
                    aria-current={n === currentPage ? 'page' : undefined}
                    onClick={() => void setAdminUrl({ page: n })}
                  >
                    {n}
                  </Button>
                ))}
                <IconButton
                  label="Next page"
                  text="Next"
                  labelFrom="sm"
                  icon={<NavArrowRight />}
                  variant="outline"
                  disabled={currentPage >= pageCount}
                  onClick={() => void setAdminUrl({ page: currentPage + 1 })}
                />
              </div>
            </nav>
            </>
          )}
        </div>
      ) : null}

      {tab === 'add' ? (
        <form className="admin-form" onSubmit={(e) => void handleSubmit(e)}>
          <p className="muted">
            Step 1 of 2 — publish the problem text and solution. Attach CSV tables on the{' '}
            <Button type="button" variant="link" className="h-auto px-0" onClick={() => setTab('dataset')}>
              Add dataset
            </Button>{' '}
            tab.
          </p>

          {editingId ? (
            <div className="admin-edit-banner">
              Editing <code>{editingId}</code>
              <Button type="button" variant="outline" size="sm" onClick={() => resetForm()}>
                Cancel edit
              </Button>
            </div>
          ) : null}

          <div className="admin-grid">
            <label>
              Number
              <Input
                type="number"
                min={1}
                value={form.number}
                onChange={(e) => setForm({ ...form, number: Number(e.target.value) })}
                required
              />
            </label>
            <label>
              Difficulty
              <OptionSelect
                value={form.difficulty}
                onValueChange={(value) =>
                  setForm({
                    ...form,
                    difficulty: value as BankQuestion['difficulty'],
                  })
                }
                options={[
                  { value: 'Beginner', label: 'Beginner' },
                  { value: 'Intermediate', label: 'Intermediate' },
                  { value: 'Advanced', label: 'Advanced' },
                ]}
              />
            </label>
          </div>

          <label>
            Title
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </label>

          <label>
            Prompt
            <Textarea
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
              rows={3}
            />
          </label>

          <div className="admin-grid">
            <label>
              Topic
              <Input
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
              />
            </label>
            <label>
              Tags (comma separated)
              <Input
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
              />
            </label>
          </div>

          <label>
            Reference solution SQL
            <textarea
              className="sql-editor short"
              value={form.solutionSql}
              onChange={(e) => setForm({ ...form, solutionSql: e.target.value })}
              spellCheck={false}
              required
            />
          </label>

          <label>
            Starter SQL
            <textarea
              className="sql-editor short"
              value={form.starterSql}
              onChange={(e) => setForm({ ...form, starterSql: e.target.value })}
              spellCheck={false}
            />
          </label>

          <label>
            Explanation
            <Textarea
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              rows={3}
            />
          </label>

          <div className="admin-grid">
            <label>
              Input note
              <Input
                value={form.inputNote}
                onChange={(e) => setForm({ ...form, inputNote: e.target.value })}
              />
            </label>
            <label>
              Expected output note
              <Input
                value={form.expectedOutputNote}
                onChange={(e) => setForm({ ...form, expectedOutputNote: e.target.value })}
              />
            </label>
          </div>

          <Button type="submit" disabled={busy}>
            {editingId ? 'Save question' : 'Publish question → then add dataset'}
          </Button>
        </form>
      ) : null}

      {tab === 'dataset' ? (
        <div className="admin-import">
          <p className="muted">
            Step 2 — give this question tables. Prefer reusing what already exists; upload a CSV only
            when you need new data.
          </p>

          {customQuestions.length === 0 ? (
            <Alert>
              <AlertDescription>
                No questions yet.{' '}
                <Button type="button" variant="link" className="h-auto px-0" onClick={() => setTab('add')}>
                  Add a question
                </Button>{' '}
                first, then come back here.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <label>
                Question
                <OptionSelect
                  value={datasetQuestionId}
                  onValueChange={setDatasetQuestionId}
                  options={customQuestions.map((q) => ({
                    value: q.id,
                    label: `Q${q.number}. ${q.title}`,
                  }))}
                />
              </label>

              <section className="admin-dataset-block">
                <h3>1. Use system tables (already in the app)</h3>
                <p className="muted">
                  Shared practice data — no CSV needed. Pick the tables this question should show.
                </p>
                <div className="admin-table-chips">
                  {KNOWN_TABLES.map((name) => {
                    const active = systemTables.includes(name)
                    return (
                      <Button
                        key={name}
                        type="button"
                        size="sm"
                        variant={active ? 'default' : 'outline'}
                        onClick={() => toggleSystemTable(name)}
                      >
                        {name}
                      </Button>
                    )
                  })}
                </div>
                <Button
                  type="button"
                  disabled={busy || !selectedQuestion}
                  onClick={() => void saveSystemTables()}
                >
                  Save system table assignment
                </Button>
              </section>

              <section className="admin-dataset-block">
                <h3>2. Reuse an uploaded dataset</h3>
                <p className="muted">
                  Copy a CSV table that was already attached to another question.
                </p>
                {reusableOptions.length === 0 ? (
                  <p className="muted">No uploaded datasets to reuse yet — upload one below first.</p>
                ) : (
                  <div className="admin-grid">
                    <label>
                      Existing table
                      <OptionSelect
                        value={reuseKey}
                        placeholder="Select…"
                        onValueChange={setReuseKey}
                        options={reusableOptions.map((opt) => ({
                          value: opt.key,
                          label: opt.label,
                        }))}
                      />
                    </label>
                    <div className="admin-inline-action">
                      <Button
                        type="button"
                        disabled={busy || !reuseKey}
                        onClick={() => void reuseExistingDataset()}
                      >
                        Assign to this question
                      </Button>
                    </div>
                  </div>
                )}
              </section>

              <section className="admin-dataset-block">
                <h3>3. Upload a new CSV</h3>
                <p className="muted">Only when this question needs data that is not already available.</p>
                <div className="admin-grid">
                  <label>
                    Table name
                    <Input
                      value={tableName}
                      onChange={(e) => setTableName(sanitizeTableName(e.target.value))}
                      placeholder="employees"
                      required
                    />
                  </label>
                </div>

                <div className="admin-import-actions">
                  <Button type="button" asChild>
                    <label aria-label="Upload CSV" title="Upload CSV">
                      <Upload />
                      CSV
                      <input
                        type="file"
                        accept=".csv,text/csv"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) void handleCsvFile(file)
                          e.target.value = ''
                        }}
                      />
                    </label>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      downloadText('datadojo-dataset-template.csv', SAMPLE_DATA_CSV, 'text/csv')
                    }
                  >
                    <Download />
                    Sample CSV
                  </Button>
                </div>

                {csvFileName ? (
                  <p>
                    File: <strong>{csvFileName}</strong>
                    {csvPreview
                      ? ` · ${csvPreview.columns.length} columns · ${csvPreview.rows.length} rows`
                      : null}
                  </p>
                ) : null}

                {csvPreview && csvPreview.columns.length > 0 ? (
                  <>
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            {csvPreview.columns.map((c, idx) => (
                              <th key={c}>
                                {c}
                                <span className="muted"> · {csvPreview.types[idx]}</span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {csvPreview.rows.slice(0, 8).map((row, i) => (
                            <tr key={i}>
                              {row.map((cell, j) => (
                                <td key={j}>{cell === null ? 'NULL' : String(cell)}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {csvPreview.rows.length > 8 ? (
                      <p className="muted">Showing first 8 of {csvPreview.rows.length} rows.</p>
                    ) : null}
                    <Button type="button" disabled={busy} onClick={() => void saveDataset()}>
                      Save new table to question
                    </Button>
                  </>
                ) : null}
              </section>

              <div className="custom-list">
                <h3>Attached to this question</h3>
                <p className="muted">
                  System tables:{' '}
                  {systemTables.length ? systemTables.map((t) => <code key={t}>{t} </code>) : 'none'}
                </p>
                {questionDatasets.length === 0 ? (
                  <p className="muted">No custom CSV tables attached.</p>
                ) : (
                  <ul>
                    {questionDatasets.map((ds) => (
                      <li key={ds.id}>
                        <span>
                          <code>{ds.tableName}</code> · {ds.columns.length} cols · {ds.rows.length}{' '}
                          rows
                        </span>
                        <IconButton
                          label="Delete table"
                          text="Delete"
                          labelFrom="sm"
                          icon={<Trash />}
                          variant="destructive"
                          disabled={busy}
                          onClick={() => void removeDataset(ds)}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      ) : null}
    </section>
  )
}
