import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useOutletContext } from 'react-router'
import Icon from '../../components/ui/Icon'
import HabitProgressDialog from './HabitProgressDialog'
import HabitSymbol from './HabitSymbol'
import { habitColors, habitProgress } from './habitTracking'
import { saveHabit } from './habitsSlice'

export default function DayHabitRow({ habit, date, editable }) {
  const dispatch = useDispatch()
  const { activity, celebrateHabit } = useOutletContext()
  const { loadId, pending, checkIns, today } = useSelector((state) => state.habits)
  const [logging, setLogging] = useState(null)
  const [error, setError] = useState(null)
  const { amount, target, unit, completedWhileFrozen } = habitProgress(habit, date)
  const checkIn = checkIns[habit.id]
  const current = checkIn?.date === date ? checkIn.amount : amount
  const done = current >= target
  const frozenToday = date === today && habit.frozen_days?.includes(date) && !done
  const measured = target !== 1 || Boolean(unit)
  const busy = Boolean(loadId || pending?.id === habit.id || checkIn)

  async function logProgress(event) {
    if (busy) return
    const origin = event.currentTarget.getBoundingClientRect()
    if (measured) {
      setLogging(origin)
      return
    }
    setError(null)
    const next = done ? 0 : 1
    const result = await dispatch(saveHabit({ id: habit.id, checkIn: { date, amount: next } }))
    if (saveHabit.fulfilled.match(result)) {
      if (next > current) celebrateHabit({ previous: current, amount: next, target }, origin, date, activity?.completed_today)
    } else {
      setError(result.payload?.message ?? 'Could not log progress.')
    }
  }

  const time = habit.planned_time?.slice(0, 5)
  return <div className="flex h-[var(--task-row-height)] items-start gap-2 rounded-xl px-2.5 py-1.5 hover:bg-current/5" style={habitColors(habit.color)}>
    <HabitSymbol symbol={habit.symbol} title={habit.title} animated={habit.animated} />
    <div className="min-w-0 flex-1">
      <div className="habit-day-name truncate text-xs font-semibold" title={habit.title}>{habit.title}</div>
      <div className="truncate text-[10px] text-muted">{['Habit', time, (measured || current > target) && `${current}/${target} ${unit ?? 'times'}`].filter(Boolean).join(' · ')}</div>
      {error && <div role="alert" className="truncate text-[10px] text-[var(--theme-danger)]" title={error}>{error}</div>}
    </div>
    {frozenToday ? <Link to="/habits" className="shrink-0 rounded-lg border border-soft bg-[var(--theme-tint)] px-2 py-1.5 text-[10px] font-semibold text-[var(--theme-ink)] no-underline hover:underline" aria-label={`Manage freeze for ${habit.title}`}>
      <span aria-hidden="true">❄ </span>Frozen
    </Link> : editable ? <button type="button" onClick={logProgress} aria-disabled={busy || undefined}
      aria-label={`${measured ? 'Log progress for' : 'Check in for'} ${habit.title}`} aria-pressed={measured ? undefined : done}
      className={`grid size-8 shrink-0 place-items-center rounded-lg border ${done && completedWhileFrozen ? 'habit-day-gold' : 'border-[var(--habit-ink)] text-[var(--habit-ink)] hover:bg-current/5 aria-pressed:bg-[var(--habit-color)] aria-pressed:text-[var(--habit-on-color)]'}`}>
      <Icon name={done ? 'check' : 'plus'} size={15} />
    </button> : done && <Icon name="check" className="shrink-0 text-[var(--habit-ink)]" />}
    {editable && done && !measured && <button type="button" aria-label={`Log more for ${habit.title}`} aria-disabled={busy || undefined}
      onClick={(event) => { if (!busy) setLogging(event.currentTarget.getBoundingClientRect()) }}
      className="grid size-8 shrink-0 place-items-center rounded-lg text-[var(--habit-ink)] hover:bg-current/5">
      <Icon name="plus" size={14} />
    </button>}
    {logging && <HabitProgressDialog habit={habit} date={date} busy={busy} onClose={() => setLogging(null)}
      onRecord={(progress) => celebrateHabit(progress, logging, date, activity?.completed_today)} />}
  </div>
}
