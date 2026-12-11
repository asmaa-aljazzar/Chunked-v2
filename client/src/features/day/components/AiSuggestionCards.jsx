import { useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Icon from '../../../components/ui/Icon'
import { saveDayTask } from '../daySlice'
import { TASK_TITLE_MAX_LENGTH } from '../taskLimits'

const priorityLabels = { low: 'Low', medium: 'Usual', high: 'Important' }
const normalize = (value) => String(value ?? '').trim().toLowerCase()
const stepTitle = (step) => step.trim().slice(0, TASK_TITLE_MAX_LENGTH)

function Recommendation({ label, value, reason, same, onApply, disabled }) {
  return <div className="min-w-0 rounded-xl border border-[#d7dfd1] bg-[#fffefb] p-3">
    <h4 className="m-0 text-[11px] font-medium text-muted">{label}</h4>
    <p className="mb-0 mt-1 text-sm font-semibold text-[#253a30]">{value}</p>
    <details className="mt-2 text-[11px] text-muted"><summary className="w-fit cursor-pointer">Why this?</summary><p className="mt-2">{reason}</p></details>
    {same ? <p className="mb-0 mt-3 text-[11px] text-[#52755b]">Already selected</p> : onApply && <button type="button" onClick={onApply} disabled={disabled} className="mt-3 min-h-10 rounded-lg border border-[#b7c8b3] px-3 text-xs font-semibold text-[#345a47] hover:bg-[#edf2e9] disabled:opacity-50">Use {label.toLowerCase()}</button>}
  </div>
}

export default function AiSuggestionCards({ suggestion, chunkName, history, task, onApply, isSaving, draft }) {
  const dispatch = useDispatch()
  const { tasks, mutationStatus } = useSelector((state) => state.day)
  const [creating, setCreating] = useState(null)
  const [error, setError] = useState(null)
  const lock = useRef(false)
  const saving = isSaving || mutationStatus === 'loading'
  const sameChunk = String(task.chunkId ?? '') === String(suggestion.chunk_id ?? '')
  const samePriority = task.priority === suggestion.priority
  const exists = (step) => tasks.some((item) => item.plannedDate === task.plannedDate && normalize(item.title) === normalize(stepTitle(step)))

  async function createStep(step, index) {
    if (lock.current || saving || exists(step)) return
    lock.current = true
    setCreating(index)
    setError(null)
    try {
      const result = await dispatch(saveDayTask({ title: stepTitle(step), description: step.length > TASK_TITLE_MAX_LENGTH ? step : '', plannedDate: task.plannedDate, chunkId: suggestion.chunk_id, priority: suggestion.priority, goalId: task.goalId || null }))
      if (saveDayTask.rejected.match(result)) setError(result.payload?.message ?? 'Could not create this task. Try again.')
    } finally {
      lock.current = false
      setCreating(null)
    }
  }

  return <div className="mt-4 space-y-3 text-xs leading-5">
    <section className="rounded-xl border border-[#d7dfd1] bg-[#fffefb] p-4">
      <h4 className="m-0 text-sm font-semibold text-[#345a47]">A possible plan</h4>
      <p className="mb-0 mt-2 text-muted">{suggestion.summary}</p>
      <div className="mt-3 grid gap-3 @sm:grid-cols-2">
        <Recommendation label="Chunk" value={chunkName} reason={suggestion.chunk_reason} same={sameChunk} onApply={onApply ? () => onApply({ chunk_id: suggestion.chunk_id }) : undefined} disabled={saving} />
        <Recommendation label="Priority" value={priorityLabels[suggestion.priority]} reason={suggestion.priority_reason} same={samePriority} onApply={onApply ? () => onApply({ priority: suggestion.priority }) : undefined} disabled={saving} />
      </div>
      {onApply && !(sameChunk && samePriority) && <button type="button" onClick={() => onApply({ chunk_id: suggestion.chunk_id, priority: suggestion.priority })} disabled={saving} className="mt-3 min-h-11 w-full rounded-xl bg-[#3f6e5d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#345a47] disabled:opacity-50">{saving ? 'Saving…' : 'Apply suggestions'}</button>}
      {draft && <p className="mb-0 mt-2 text-[10px] text-muted">Updates your draft. Save when ready.</p>}
    </section>
    <section className="rounded-xl border border-[#d7dfd1] bg-[#fffefb] p-4">
      <h4 className="m-0 flex items-center gap-2 text-xs font-semibold text-[#345a47]"><Icon name="sliders" size={15} />{suggestion.workload_level === 'uncertain' ? 'Still learning your routine' : suggestion.workload_level === 'busy' ? 'Consider a lighter plan' : 'Your plan looks manageable'}</h4>
      <p className="mb-0 mt-1 text-[11px] text-muted">{suggestion.workload_level === 'uncertain' ? 'There is not enough history to estimate your workload yet.' : suggestion.workload_advice}</p>
      {normalize(suggestion.best_time) !== normalize(chunkName) && <div className="mt-3 border-t border-soft pt-3"><h4 className="m-0 text-xs font-semibold text-[#345a47]">Time to try: {suggestion.best_time}</h4><p className="mb-0 mt-1 text-[11px] text-muted">{suggestion.time_evidence === 'history' ? suggestion.time_reason : 'A starting point while we learn your routine.'}</p></div>}
    </section>
    {suggestion.next_steps?.length > 0 && <section aria-label="Suggested next steps" className="rounded-xl border border-[#d7dfd1] bg-[#fffefb] p-4">
      <h4 className="m-0 text-sm font-semibold text-[#345a47]">Small next steps</h4>
      <p className="mb-0 mt-1 text-[11px] text-muted">Create only what you need. Each task saves immediately to {task.plannedDate}, in {chunkName}.</p>
      <ol className="m-0 mt-3 list-none space-y-2 p-0">{suggestion.next_steps.map((step, index) => {
        const added = exists(step)
        return <li key={`${index}-${step}`} className="flex flex-wrap items-center gap-3 rounded-xl bg-[#f4f6f0] p-3">
          <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-[#e3ecdf] text-[10px] text-[#52755b]">{index + 1}</span>
          <span className="min-w-0 flex-1 basis-32 text-xs text-[#46564b]">{step}</span>
          <button type="button" onClick={() => createStep(step, index)} disabled={saving || added || creating !== null} aria-label={added ? `Already in your day: ${step}` : `Create task: ${step}`} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#b7c8b3] bg-[#fffefb] px-3 py-2 text-[11px] font-semibold text-[#345a47] hover:bg-[#e3ecdf] disabled:opacity-60"><Icon name={added ? 'check' : 'plus'} size={14} />{added ? 'In your day' : creating === index ? 'Creating…' : 'Create task'}</button>
        </li>
      })}</ol>
      <p role="status" className="sr-only">{suggestion.next_steps.filter(exists).length} suggested steps are in your day.</p>
      {error && <p role="alert" className="mt-3 text-xs text-[#a34f43]">{error}</p>}
    </section>}
    <details className="px-1 text-[10px] text-muted"><summary className="w-fit cursor-pointer">What informed this suggestion?</summary><p className="mt-2">{history?.completed_tasks ?? 0} recent completions and {history?.focus_sessions ?? 0} focus sessions. Times use {history?.timezone ?? 'your timezone'}.</p><p className="mt-1">{suggestion.time_reason}</p></details>
  </div>
}
