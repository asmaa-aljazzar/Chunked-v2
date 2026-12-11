import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchAiUsage } from '../../features/ai/aiUsageSlice'

export default function AiUsageIndicator({ dark = false, compact = false }) {
  const dispatch = useDispatch()
  const { usage, status } = useSelector((state) => state.aiUsage)

  useEffect(() => {
    dispatch(fetchAiUsage())
    const refresh = () => dispatch(fetchAiUsage())
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [dispatch])

  useEffect(() => {
    if (!usage?.resets_at) return
    const timer = window.setTimeout(() => dispatch(fetchAiUsage()), Math.max(1000, new Date(usage.resets_at).getTime() - Date.now() + 1000))
    return () => window.clearTimeout(timer)
  }, [dispatch, usage?.resets_at])

  return (
    <div aria-live="polite" className={`min-w-0 rounded-xl border px-3 py-2 text-xs ${dark ? 'border-white/15 bg-white/5 text-white/85' : 'border-[#c8d6c6] bg-[#f3f6ef] text-[#345a47]'}`}>
      {usage
        ? <><p className="m-0 font-semibold tabular-nums">{compact ? `AI ${usage.remaining}/${usage.limit}` : `AI: ${usage.remaining}/${usage.limit} left today`}</p>{!compact && <p className={`m-0 mt-1 text-[10px] ${dark ? 'text-white/55' : 'text-[#707b70]'}`}>Shared across Chunked · Resets at midnight</p>}</>
        : status === 'error' ? <button type="button" onClick={() => dispatch(fetchAiUsage())} className="text-inherit">Retry AI allowance</button>
          : <p className="m-0 font-semibold">{compact ? 'AI' : 'AI allowance'}</p>}
    </div>
  )
}
