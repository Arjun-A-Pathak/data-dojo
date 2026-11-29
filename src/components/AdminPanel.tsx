import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useQueryStates } from 'nuqs'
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
          <h2>Admin console</h2>
          <p>
            Add the <strong>question</strong>, then assign data — reuse system tables, copy an
            existing upload, or add a new CSV.
          </p>
        </div>
        <div className="admin-head-meta">
          <span className={`admin-store-pill ${mode === 'cloud' ? 'cloud' : 'local'}`}>
            Store: {mode === 'cloud' ? 'Supabase DB' : 'This browser (local)'}
          </span>
          <button type="button" className="ghost-btn" onClick={onRefresh} disabled={loading || busy}>
            Refresh
          </button>
        </div>
      </header>

      {!isSupabaseConfigured() ? (
        <div className="warn-banner">
          Supabase env vars are not set yet. Questions and datasets save locally until cloud is
          configured. Run migrations <code>004_question_datasets.sql</code> and{' '}
          <code>005_related_tables.sql</code> when you move to cloud.
        </div>
      ) : null}

      <nav className="admin-tabs" aria-label="Admin sections">
        {(
          [
            ['overview', 'Overview'],
            ['problems', `Problems (${customQuestions.length})`],
            ['add', editingId ? 'Edit question' : 'Add question'],
            ['dataset', 'Assign dataset'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? 'active' : ''}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {error ? <div className="error-banner">{error}</div> : null}
      {ok ? <div className="success-banner">{ok}</div> : null}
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
                <button type="button" className="primary-btn" onClick={() => setTab('add')}>
                  Add question
                </button>
                <button type="button" className="ghost-btn" onClick={() => setTab('dataset')}>
                  Add dataset (CSV)
                </button>
                <button
                  type="button"
                  className="ghost-btn"
                  disabled={busy || loading}
                  onClick={() => void restoreFromSeedFile()}
                >
                  Restore seed JSON to DB
                </button>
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
              <button
                type="button"
                className="primary-btn"
                disabled={busy}
                onClick={() => void saveDetectedTables()}
              >
                Save detected tables
              </button>
            </div>
          ) : null}
          <div className="admin-toolbar">
            <label className="admin-search-label">
              <span className="sr-only">Search problems</span>
              <input
                type="search"
                placeholder="Search id, title, topic, tags…"
                value={query}
                onChange={(e) => {
                  void setAdminUrl({ q: e.target.value, page: 1 })
                }}
              />
            </label>
            <select
              value={diffFilter}
              onChange={(e) => {
                void setAdminUrl({
                  difficulty: e.target.value as typeof diffFilter,
                  page: 1,
                })
              }}
              aria-label="Filter by difficulty"
            >
              <option value="All">All difficulties</option>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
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
                          <span className={`admin-diff ${q.difficulty.toLowerCase()}`}>
                            {q.difficulty}
                          </span>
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
                            <button
                              type="button"
                              className={needsTables ? 'primary-btn' : 'ghost-btn'}
                              onClick={() => openDatasetFor(q.id)}
                            >
                              {needsTables ? 'Assign tables' : 'Tables'}
                            </button>
                            <button type="button" className="ghost-btn" onClick={() => startEdit(q)}>
                              Edit
                            </button>
                            <button
                              type="button"
                              className="ghost-btn danger"
                              disabled={busy}
                              onClick={() => void handleDelete(q.id)}
                            >
                              Delete
                            </button>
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
                  <span>Rows</span>
                  <select
                    value={pageSize}
                    aria-label="Rows per page"
                    onChange={(e) => {
                      void setAdminUrl({
                        size: Number(e.target.value),
                        page: 1,
                      })
                    }}
                  >
                    {PAGE_SIZES.map((n) => (
                      <option key={n} value={n}>
                        {n} per page
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="admin-pager-btns">
                <button
                  type="button"
                  className="ghost-btn"
                  disabled={currentPage <= 1}
                  onClick={() => void setAdminUrl({ page: currentPage - 1 })}
                >
                  Previous
                </button>
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={n === currentPage ? 'primary-btn' : 'ghost-btn'}
                    aria-current={n === currentPage ? 'page' : undefined}
                    onClick={() => void setAdminUrl({ page: n })}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  className="ghost-btn"
                  disabled={currentPage >= pageCount}
                  onClick={() => void setAdminUrl({ page: currentPage + 1 })}
                >
                  Next
                </button>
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
            <button type="button" className="linkish" onClick={() => setTab('dataset')}>
              Add dataset
            </button>{' '}
            tab.
          </p>

          {editingId ? (
            <div className="admin-edit-banner">
              Editing <code>{editingId}</code>
              <button type="button" className="ghost-btn" onClick={() => resetForm()}>
                Cancel edit
              </button>
            </div>
          ) : null}

          <div className="admin-grid">
            <label>
              Number
              <input
                type="number"
                min={1}
                value={form.number}
                onChange={(e) => setForm({ ...form, number: Number(e.target.value) })}
                required
              />
            </label>
            <label>
              Difficulty
              <select
                value={form.difficulty}
                onChange={(e) =>
                  setForm({
                    ...form,
                    difficulty: e.target.value as BankQuestion['difficulty'],
                  })
                }
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </label>
          </div>

          <label>
            Title
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </label>

          <label>
            Prompt
            <textarea
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
              rows={3}
            />
          </label>

          <div className="admin-grid">
            <label>
              Topic
              <input
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
              />
            </label>
            <label>
              Tags (comma separated)
              <input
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
            <textarea
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              rows={3}
            />
          </label>

          <div className="admin-grid">
            <label>
              Input note
              <input
                value={form.inputNote}
                onChange={(e) => setForm({ ...form, inputNote: e.target.value })}
              />
            </label>
            <label>
              Expected output note
              <input
                value={form.expectedOutputNote}
                onChange={(e) => setForm({ ...form, expectedOutputNote: e.target.value })}
              />
            </label>
          </div>

          <button type="submit" className="primary-btn" disabled={busy}>
            {editingId ? 'Save question' : 'Publish question → then add dataset'}
          </button>
        </form>
      ) : null}

      {tab === 'dataset' ? (
        <div className="admin-import">
          <p className="muted">
            Step 2 — give this question tables. Prefer reusing what already exists; upload a CSV only
            when you need new data.
          </p>

          {customQuestions.length === 0 ? (
            <div className="warn-banner">
              No questions yet.{' '}
              <button type="button" className="linkish" onClick={() => setTab('add')}>
                Add a question
              </button>{' '}
              first, then come back here.
            </div>
          ) : (
            <>
              <label>
                Question
                <select
                  value={datasetQuestionId}
                  onChange={(e) => setDatasetQuestionId(e.target.value)}
                >
                  {customQuestions.map((q) => (
                    <option key={q.id} value={q.id}>
                      Q{q.number}. {q.title}
                    </option>
                  ))}
                </select>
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
                      <button
                        key={name}
                        type="button"
                        className={`admin-chip-toggle ${active ? 'active' : ''}`}
                        onClick={() => toggleSystemTable(name)}
                      >
                        {name}
                      </button>
                    )
                  })}
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  disabled={busy || !selectedQuestion}
                  onClick={() => void saveSystemTables()}
                >
                  Save system table assignment
                </button>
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
                      <select value={reuseKey} onChange={(e) => setReuseKey(e.target.value)}>
                        <option value="">Select…</option>
                        {reusableOptions.map((opt) => (
                          <option key={opt.key} value={opt.key}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="admin-inline-action">
                      <button
                        type="button"
                        className="primary-btn"
                        disabled={busy || !reuseKey}
                        onClick={() => void reuseExistingDataset()}
                      >
                        Assign to this question
                      </button>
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
                    <input
                      value={tableName}
                      onChange={(e) => setTableName(sanitizeTableName(e.target.value))}
                      placeholder="employees"
                      required
                    />
                  </label>
                </div>

                <div className="admin-import-actions">
                  <label className="primary-btn admin-file-btn">
                    Upload CSV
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
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() =>
                      downloadText('datadojo-dataset-template.csv', SAMPLE_DATA_CSV, 'text/csv')
                    }
                  >
                    Download sample CSV
                  </button>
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
                    <button
                      type="button"
                      className="primary-btn"
                      disabled={busy}
                      onClick={() => void saveDataset()}
                    >
                      Save new table to question
                    </button>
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
                        <button
                          type="button"
                          className="ghost-btn danger"
                          disabled={busy}
                          onClick={() => void removeDataset(ds)}
                        >
                          Delete
                        </button>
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
