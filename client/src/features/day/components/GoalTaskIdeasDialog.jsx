import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useDispatch, useSelector } from 'react-redux'
import api from '../../../api'
import Modal from '../../../components/ui/Modal'
import Icon from '../../../components/ui/Icon'
import GoalSelect from '../../goals/GoalSelect'
import { saveDayTask } from '../daySlice'

const normalize = (value) => value.trim().toLowerCase()
export default function GoalTaskIdeasDialog({ date, chunk, initialGoalId, onClose }) {
  const dispatch = useDispatch()
  const { tasks, mutationStatus } = useSelector((state) => state.day)
  const { items: goals } = useSelector((state) => state.goals)
  const usage = useSelector((state) => state.aiUsage.usage)
  const [goalId, setGoalId] = useState(String(initialGoalId ?? ''))
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(null)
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
    setError(null)
    try {
      const { data } = await api.post('/api/tasks/ideas', { goal_id: goalId ? Number(goalId) : null, planned_date: date, chunk_id: chunk?.id ?? null }, { signal: controller.signal, timeout: 45000 })
      if (!controller.signal.aborted) setResult(data)
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause.response?.data?.message ?? 'Could not get suggestions. Try again.')
    } finally {
      if (requestRef.current === controller) { requestRef.current = null; setLoading(false) }
    }
  }

  async function create(idea, index) {
    if (createLock.current || saving || exists(idea)) return
    createLock.current = true
    setCreating(index)
    setError(null)
    try {
      const action = await dispatch(saveDayTask({ title: idea.title, description: idea.description ?? '', goalId: idea.goal_id, plannedDate: idea.planned_date, chunkId: idea.chunk_id, priority: idea.priority }))
      if (saveDayTask.rejected.match(action)) setError(action.payload?.message ?? 'Could not create this task. Try again.')
    } finally { createLock.current = false; setCreating(null) }
  }

  return <Modal eyebrow="A little direction" title="Find a small next step." titleClassName="mt-2 text-xl font-semibold" onClose={() => { if (!saving) onClose() }} className="max-w-lg">
    <p className="mt-3 text-sm text-muted">Get ideas from your tasks and recent history. Choose a goal if you would like a little more direction.</p>
    <div className="mt-4"><GoalSelect value={goalId} onChange={changeGoal} emptyLabel="Use my tasks and history" disabled={saving} /></div>
    {goal?.description && <p className="mt-3 rounded-xl bg-[#f4f3ec] p-3 text-xs text-muted">{goal.description}</p>}
    <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-[#52755b]"><span className="rounded-full bg-[#edf2e9] px-3 py-1.5">{date}</span><span className="rounded-full bg-[#edf2e9] px-3 py-1.5">{chunk?.name ?? 'Unassigned'}</span>{usage && <span className="rounded-full bg-[#edf2e9] px-3 py-1.5">{usage.remaining}/{usage.limit} AI requests left today</span>}</div>
    <button type="button" onClick={suggest} disabled={loading || saving || usage?.remaining === 0} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#3f6e5d] px-4 py-3 text-xs font-semibold text-white hover:bg-[#345a47] disabled:opacity-50"><Icon name="compass" size={15} />{loading ? 'Finding a small next step…' : result ? 'Suggest other tasks' : 'Suggest tasks'}</button>
    {usage?.remaining === 0 && <p className="mt-2 text-xs text-muted">You have used today's AI requests. You can still create tasks yourself.</p>}
    {loading && <p role="status" className="mt-3 text-xs text-muted">Looking at your tasks, recent progress{goal ? ', and selected goal' : ''}…</p>}
    {error && <p role="alert" className="mt-3 text-xs text-[#a34f43]">{error}</p>}
    {result && <section aria-label="Task ideas" className="mt-5 space-y-3">
      <h3 className="m-0 text-sm font-semibold">Small steps to consider</h3>
      <p className="text-[11px] text-muted">Nothing is saved until you choose Create task. {goal ? `Each task will be linked to ${goal.title}.` : 'Tasks will be created without a goal.'}</p>
      {result.suggestions.length === 0 && <p role="status" className="rounded-xl bg-[#edf2e9] p-4 text-xs text-muted">No new ideas this time. Existing or repeated tasks were filtered out. Try another request or add your own.</p>}
      {result.suggestions.map((idea, index) => {
        const added = exists(idea)
        return <article key={idea.title} className="rounded-xl border border-soft bg-white p-4">
          <h4 className="m-0 text-sm font-semibold">{idea.title}</h4>
          {idea.description && <p className="mb-0 mt-2 text-xs text-muted">{idea.description}</p>}
          <p className="mt-2 text-[11px] text-[#52755b]">{idea.reason}</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><span className="text-[10px] text-muted">Priority: {{ low: 'Low', medium: 'Usual', high: 'Important' }[idea.priority]}</span><button type="button" onClick={() => create(idea, index)} disabled={saving || added || creating !== null} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#b7c8b3] bg-[#edf2e9] px-3 py-2 text-xs font-semibold text-[#345a47] hover:bg-[#dfe9da] disabled:opacity-60"><Icon name={added ? 'check' : 'plus'} size={14} />{added ? 'In your day' : creating === index ? 'Creating…' : 'Create task'}</button></div>
        </article>
      })}
      <p role="status" className="sr-only">{result.suggestions.filter(exists).length} suggested tasks are in your day.</p>
      <details className="text-[10px] text-muted"><summary className="w-fit cursor-pointer">What informed these ideas?</summary><p>{result.history.goal_tasks} linked goal tasks and {result.history.recent_tasks} recent tasks were considered as samples.</p></details>
    </section>}
    <div className="mt-5 flex items-center justify-between gap-3 border-t border-soft pt-3"><button type="button" onClick={onClose} disabled={saving} className="min-h-10 rounded-lg px-3 text-xs text-muted hover:bg-[#eeeee5]">Done</button><Link to="/goals" className="text-xs font-medium text-[#3f6e5d] underline">Your goals</Link></div>
  </Modal>
}
