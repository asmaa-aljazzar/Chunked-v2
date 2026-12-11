import StreakFlame from '../ui/StreakFlame'

export default function ActivityStreak({ activity, compact = false }) {
  if (!activity) return null
  const { streak, completed_today: complete } = activity
  const label = `Day streak: ${streak} ${streak === 1 ? 'day' : 'days'}`
  return <span className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#efc59d] bg-[#fff1df] px-2 py-1 text-xs font-semibold tabular-nums text-[#853416] ${complete ? 'border-[#eaa775]' : ''}`}
    aria-label={label} title={`${label}. Visit and finish one task or habit to count today.`}>
    <StreakFlame />{compact ? streak : `${streak}-day streak`}
  </span>
}
