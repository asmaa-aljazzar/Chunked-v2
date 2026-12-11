import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../../../api'
import Skeleton from '../../../components/ui/Skeleton'
import AiSuggestionCards from './AiSuggestionCards'

export default function TaskAiSuggestion({ task, chunks, onApply, isSaving = false, draft = false }) {
  const [result, setResult] = useState(null)
  const [requestError, setRequestError] = useState(null)
  const [pendingSignature, setPendingSignature] = useState(null)
  const { usage } = useSelector((state) => state.aiUsage)
  const requestRef = useRef(null)
  // Keep the advice visible while the user creates its suggested next steps.
  const signature = JSON.stringify({ task, chunks })
  const busy = pendingSignature === signature
  const currentResult = result?.signature === signature ? result.data : null
  const error = requestError?.signature === signature ? requestError.message : null
  const suggestion = currentResult?.suggestion
  const chunkName = suggestion?.chunk_id == null ? 'Unassigned' : chunks.find((chunk) => String(chunk.id) === String(suggestion.chunk_id))?.name
  const dailyLimitReached = usage?.remaining === 0
  const ready = Boolean(task.title?.trim()) && !isSaving && !dailyLimitReached

  // Changing the draft invalidates old advice and cancels its pending request.
  useEffect(() => () => requestRef.current?.abort(), [signature])

  async function requestSuggestion() {
    if (!ready || busy) return
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    setPendingSignature(signature)
    setRequestError(null)
    setResult(null)
    try {
      const { data } = await api.post('/api/tasks/suggestions', {
        task_id: task.id ?? null,
        title: task.title.trim(),
        description: task.description || null,
        planned_date: task.plannedDate,
        chunk_id: task.chunkId === '' || task.chunkId == null ? null : Number(task.chunkId),
        priority: task.priority,
        goal_id: task.goalId === '' || task.goalId == null ? null : Number(task.goalId),
      }, { signal: controller.signal, timeout: 45000 })
      if (!controller.signal.aborted) {
        setResult({ signature, data })
      }
    } catch (error) {
      if (controller.signal.aborted) return
      const status = error.response?.status
      const message = status === 422
        ? Object.values(error.response.data.errors ?? {}).flat()[0] ?? error.response.data.message
        : [401, 403, 409, 419].includes(status)
          ? 'Your session needs refreshing. Refresh the page before asking again.'
          : error.response?.data?.message && [429, 502, 503].includes(status)
            ? error.response.data.message
            : 'Could not get an AI suggestion. Please try again.'
      setRequestError({ signature, message })
    } finally {
      if (requestRef.current === controller) setPendingSignature(null)
    }
  }

  return (
    <section aria-label="AI task suggestion" className="@container mt-5 min-w-0 rounded-2xl border border-[#c8d6c6] bg-[#edf2e9] p-4 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="m-0 text-sm font-semibold text-[#345a47]">Suggest with AI</h3>{usage && <span aria-live="polite" className="mt-1 inline-block rounded-full bg-[#fffefb] px-2 py-1 text-[10px] font-medium tabular-nums text-[#52755b]">{usage.remaining}/{usage.limit} left today · App-wide</span>}</div>
        <button type="button" onClick={requestSuggestion} disabled={!ready || busy} className="min-h-10 rounded-xl border border-[#a8b7a5] bg-[#fffefb] px-3 text-xs font-semibold text-[#345a47] hover:bg-[#e3ece2] disabled:opacity-50">
          {busy ? 'Thinking…' : suggestion ? 'Refresh suggestion' : 'Get suggestion'}
        </button>
      </div>
      {usage && <details className="mt-2 text-[10px] text-muted"><summary className="w-fit cursor-pointer">Usage details</summary><p className="mt-1">Resets at midnight ({usage.timezone}). All requests sent to AI count, including failed attempts.</p></details>}
      {dailyLimitReached && <p className="mt-2 rounded-xl border border-[#d9c9b9] bg-[#f4ece4] p-3 text-xs text-[#604f42]">Daily AI limit reached. You can still add, edit, and organize tasks.</p>}
      {!task.title?.trim() && <p className="mt-2 text-xs text-muted">Enter a task title to get a suggestion.</p>}
      {busy && <div role="status" className="mt-4 space-y-3"><span className="sr-only">Reading your task and planning history</span><Skeleton className="h-20 w-full rounded-xl" /><div className="grid gap-3 @sm:grid-cols-2">{[1, 2, 3, 4].map((id) => <Skeleton key={id} className="h-36 w-full rounded-xl" />)}</div></div>}
      {error && <p role="alert" className="mt-3 text-xs leading-5 text-[#a34f43]">{error}</p>}
      {suggestion && <AiSuggestionCards suggestion={suggestion} chunkName={chunkName} history={currentResult.history} task={task} onApply={onApply} isSaving={isSaving} draft={draft} />}
    </section>
  )
}
