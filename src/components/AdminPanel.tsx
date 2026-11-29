import { useState, type FormEvent } from 'react'
import type { BankQuestion } from '../types'

interface AdminPanelProps {
  customQuestions: BankQuestion[]
  onAdd: (question: BankQuestion) => void
  onDelete: (id: string) => void
}

const emptyForm = {
  number: 200,
  title: '',
  prompt: '',
  difficulty: 'Intermediate' as BankQuestion['difficulty'],
  topic: 'Custom',
  tags: 'custom',
  solutionSql: 'SELECT 1;',
  explanation: '',
  inputNote: 'Use the shared practice tables.',
  expectedOutputNote: 'Match the expected business logic for this question.',
}

export function AdminPanel({ customQuestions, onAdd, onDelete }: AdminPanelProps) {
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setOk(null)
    try {
      if (!form.title.trim() || !form.solutionSql.trim()) {
        throw new Error('Title and solution SQL are required')
      }
      const id = `custom-${form.number}`
      const question: BankQuestion = {
        id,
        number: Number(form.number),
        title: form.title.trim(),
        prompt: form.prompt.trim() || form.title.trim(),
        explanation: form.explanation.trim(),
        solutionSql: form.solutionSql.trim(),
        starterSql: '-- Write your SQL solution here\n',
        difficulty: form.difficulty,
        topic: form.topic.trim() || 'Custom',
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        inputNote: form.inputNote.trim(),
        expectedOutputNote: form.expectedOutputNote.trim(),
        custom: true,
      }
      onAdd(question)
      setOk(`Added question ${id}`)
      setForm((prev) => ({ ...emptyForm, number: Number(prev.number) + 1 }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add question')
    }
  }

  return (
    <section className="panel admin-panel">
      <header className="section-head">
        <h2>Admin · Add question</h2>
        <p>Only your admin account can publish new practice questions.</p>
      </header>

      <form className="admin-form" onSubmit={handleSubmit}>
        <div className="admin-grid">
          <label>
            Number
            <input
              type="number"
              min={100}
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
          Explanation
          <textarea
            value={form.explanation}
            onChange={(e) => setForm({ ...form, explanation: e.target.value })}
            rows={3}
          />
        </label>

        {error ? <div className="error-banner">{error}</div> : null}
        {ok ? <div className="success-banner">{ok}</div> : null}

        <button type="submit" className="primary-btn">
          Publish question
        </button>
      </form>

      <div className="custom-list">
        <h3>Your custom questions ({customQuestions.length})</h3>
        {customQuestions.length === 0 ? (
          <p className="muted">No custom questions yet.</p>
        ) : (
          <ul>
            {customQuestions.map((q) => (
              <li key={q.id}>
                <span>
                  Q{q.number}. {q.title}
                </span>
                <button type="button" className="ghost-btn" onClick={() => onDelete(q.id)}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
