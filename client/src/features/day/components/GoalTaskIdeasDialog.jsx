import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useDispatch, useSelector } from 'react-redux'
import api from '../../../api'
import Modal from '../../../components/ui/Modal'
import Icon from '../../../components/ui/Icon'
import GoalSelect from '../../goals/GoalSelect'
import { saveDayTask } from '../daySlice'

const normalize = (value) => value.trim().toLowerCase()
const priorityLabel = { low: 'Low', medium: 'Usual', high: 'Important' }
const priorityCard = {
  low: 'border-[var(--theme-control-border)] bg-[var(--theme-tint)] text-[var(--theme-ink)]',
  medium: 'border-[var(--theme-control-border)] bg-[var(--theme-tint-strong)] text-[var(--theme-ink)]',
  high: 'border-[var(--primary)] bg-[var(--theme-accent-tint)] text-[var(--theme-ink)]',
}

export default function GoalTaskIdeasDialog({ date, chunk, initialGoalId, onClose }) {
  const dispatch = useDispatch()
  const { tasks, mutationStatus } = useSelector((state) => state.day)
  const { items: goals } = useSelector((state) => state.goals)
  const usage = useSelector((state) => state.aiUsage.usage)
  const [goalId, setGoalId] = useState(String(initialGoalId ?? ''))
  const [workText, setWorkText] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState([])
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState(null)
  const requestRef = useRef(null)
  const createLock = useRef(false)
  const goal = goals.find((item) => String(item.id) === goalId)
  const saving = mutationStatus === 'loading'
  const exists = (idea) => tasks.some((task) => task.plannedDate === date && normalize(task.title) === normalize(idea.title))
  useEffect(() => () => requestRef.current?.abort(), [])

  function changeGoal(event) {
    requestRef.current?.abort()
    requestRef.current = null
    setGoalId(event.target.value)
    setResult(null)
    setError(null)
    setLoading(false)
  }

  async function suggest() {
    if (loading || saving || usage?.remaining === 0) return
    const controller = new AbortController()
    requestRef.current = controller
    setLoading(true)
    setResult(null)
    setSelected([])
    setError(null)
    try {
      const { data } = await api.post('/api/tasks/ideas', { goal_id: goalId ? Number(goalId) : null, planned_date: date, chunk_id: chunk?.id ?? null, work_text: workText.trim() }, { signal: controller.signal, timeout: 45000 })
      if (!controller.signal.aborted) {
        setResult(data)
        setSelected(data.suggestions.map((idea, index) => exists(idea) ? null : index).filter((index) => index !== null))
      }
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause.response?.data?.message ?? 'Could not get suggestions. Try again.')
    } finally {
      if (requestRef.current === controller) { requestRef.current = null; setLoading(false) }
    }
  }

  function toggleSelected(index) {
    setSelected((current) => current.includes(index) ? current.filter((value) => value !== index) : [...current, index])
  }

  async function createSelected() {
    if (createLock.current || saving || selected.length === 0) return
    createLock.current = true
    setCreating(true)
    setError(null)
    const completedIndices = []
    try {
      for (const index of selected) {
        const idea = result.suggestions[index]
        if (!idea || exists(idea)) continue
        const action = await dispatch(saveDayTask({ title: idea.title, description: idea.description ?? '', goalId: idea.goal_id, plannedDate: idea.planned_date, chunkId: idea.chunk_id, priority: idea.priority }))
        if (saveDayTask.rejected.match(action)) {
          setError(action.payload?.message ?? 'Some tasks could not be created. Try again.')
          break
        }
        completedIndices.push(index)
      }
      if (completedIndices.length) setSelected((current) => current.filter((index) => !completedIndices.includes(index)))
    } finally { createLock.current = false; setCreating(false) }
  }

  return <Modal eyebrow="A little direction" title="Turn your work into steps." titleClassName="mt-2 text-xl font-semibold" onClose={() => { if (!saving && !creating) onClose() }} className="max-w-lg">
    <p className="mt-3 text-sm text-muted">Describe what you need to do in a paragraph. We’ll break it into manageable tasks that you can choose before adding to your day.</p>
    <label className="mt-4 block text-xs font-semibold text-[var(--theme-text)]">What do you have to work on?
      <textarea value={workText} onChange={(event) => setWorkText(event.target.value)} maxLength={4000} rows={4} disabled={loading || creating}
        placeholder="For example: Prepare for the team review by gathering the latest numbers, checking the draft, and making a short presentation."
        className="mt-2 w-full resize-y rounded-xl border border-soft bg-[var(--theme-surface)] px-3 py-2.5 text-sm font-normal text-[var(--theme-text)] outline-none focus:border-[var(--theme-control-border)] disabled:opacity-60" />
    </label>
    <div className="mt-4"><GoalSelect value={goalId} onChange={changeGoal} emptyLabel="Use my tasks and history" disabled={saving} /></div>
    {goal?.description && <p className="mt-3 rounded-xl bg-[var(--theme-tint)] p-3 text-xs text-muted">{goal.description}</p>}
    <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-[var(--primary)]"><span className="rounded-full bg-[var(--theme-tint)] px-3 py-1.5">{date}</span><span className="rounded-full bg-[var(--theme-tint)] px-3 py-1.5">{chunk?.name ?? 'Unassigned'}</span>{usage && <span className="rounded-full bg-[var(--theme-tint)] px-3 py-1.5">{usage.remaining}/{usage.limit} AI requests left today</span>}</div>
    <button type="button" onClick={suggest} disabled={loading || saving || creating || workText.trim().length < 10 || usage?.remaining === 0} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-3 text-xs font-semibold text-[var(--theme-on-primary)] hover:bg-[var(--theme-ink)] disabled:opacity-50"><Icon name="compass" size={15} />{loading ? 'Breaking work into steps…' : result ? 'Suggest other tasks' : 'Suggest tasks'}</button>
    {workText.trim().length > 0 && workText.trim().length < 10 && <p className="mt-2 text-xs text-muted">Add a little more detail to get useful suggestions.</p>}
    {usage?.remaining === 0 && <p className="mt-2 text-xs text-muted">You have used today's AI requests. You can still create tasks yourself.</p>}
    {loading && <p role="status" className="mt-3 text-xs text-muted">Looking at your tasks, recent progress{goal ? ', and selected goal' : ''}…</p>}
    {error && <p role="alert" className="mt-3 text-xs text-[var(--theme-danger)]">{error}</p>}
    {result && <section aria-label="Task ideas" className="mt-5 space-y-3">
      <h3 className="m-0 text-sm font-semibold">Small steps to consider</h3>
      <p className="text-[11px] text-muted">Select only the tasks you want. Each task is placed in its best-fitting chunk. {goal ? `Selected tasks will be linked to ${goal.title}.` : 'Selected tasks will be created without a goal.'}</p>
      {result.suggestions.length > 0 && <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => {
          const eligible = result.suggestions.map((idea, index) => exists(idea) ? null : index).filter((index) => index !== null)
          setSelected(selected.length === eligible.length ? [] : eligible)
        }} disabled={creating || result.suggestions.every((idea) => exists(idea))} className="text-xs font-medium text-[var(--primary)] underline">
          {selected.length === result.suggestions.filter((idea) => !exists(idea)).length ? 'Clear selection' : 'Select all'}
        </button>
        <button type="button" onClick={createSelected} disabled={creating || saving || selected.length === 0} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-[var(--theme-on-primary)] disabled:opacity-50">
          <Icon name="plus" size={14} />{creating ? 'Adding tasks…' : `Add ${selected.length} selected to day`}
        </button>
      </div>}
      {result.suggestions.length === 0 && <p role="status" className="rounded-xl bg-[var(--theme-tint)] p-4 text-xs text-muted">No new ideas this time. Existing or repeated tasks were filtered out. Try another request or add your own.</p>}
      {result.suggestions.map((idea, index) => {
        const added = exists(idea)
        return <article key={idea.title} className="rounded-xl border border-soft bg-[var(--theme-surface)] p-4">
          <label className="mb-3 flex items-center gap-2 text-xs font-medium text-[var(--theme-ink)]">
            <input type="checkbox" checked={selected.includes(index)} onChange={() => toggleSelected(index)} disabled={creating || added} />
            {added ? 'Already in your day' : 'Add this task'}
          </label>
          <h4 className="m-0 text-sm font-semibold">{idea.title}</h4>
          {idea.description && <p className="mb-0 mt-2 text-xs text-muted">{idea.description}</p>}
          <p className="mt-2 text-[11px] text-[var(--primary)]">{idea.reason}</p>
          <div className={`mt-3 flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-[11px] ${priorityCard[idea.priority] ?? priorityCard.medium}`}>
            <span className="opacity-80">Priority</span><strong>{priorityLabel[idea.priority] ?? priorityLabel.medium}</strong>
          </div>
          <div className="mt-2 rounded-lg bg-[var(--theme-tint)] px-3 py-2 text-[11px] text-[var(--theme-ink)]">
            <span className="font-semibold">Best-fit chunk:</span> {idea.chunk_name ?? (idea.chunk_id === null ? 'Unassigned' : `Chunk ${idea.chunk_id}`)}
            {idea.chunk_reason && <p className="mb-0 mt-1 text-[10px] text-muted">{idea.chunk_reason}</p>}
          </div>
        </article>
      })}
      <p role="status" className="sr-only">{result.suggestions.filter(exists).length} suggested tasks are in your day.</p>
      <details className="text-[10px] text-muted"><summary className="w-fit cursor-pointer">What informed these ideas?</summary><p>{result.history.goal_tasks} linked goal tasks and {result.history.recent_tasks} recent tasks were considered as samples.</p></details>
    </section>}
    <div className="mt-5 flex items-center justify-between gap-3 border-t border-soft pt-3"><button type="button" onClick={onClose} disabled={saving || creating} className="min-h-10 rounded-lg px-3 text-xs text-muted hover:bg-[var(--theme-tint)]">Done</button><Link to="/goals" className="text-xs font-medium text-[var(--primary)] underline">Your goals</Link></div>
  </Modal>
}
