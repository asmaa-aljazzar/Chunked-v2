import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useOutletContext } from 'react-router'
import Icon from '../../components/ui/Icon'
import SproutMascot from '../../components/user/SproutMascot'
import Pagination from '../../components/ui/Pagination'
import usePagination from '../../hooks/usePagination'
import HabitDialog from './HabitDialog'
import HabitCoachingDialog from './HabitCoachingDialog'
import HabitIntentionDialog from './HabitIntentionDialog'
import HabitTrackerGrid from './HabitTrackerGrid'
import HabitProgressDialog from './HabitProgressDialog'
import HabitSymbol from './HabitSymbol'
import { datesInMonth, datesInWeek, habitColors, habitProgress, offsetDate, offsetMonth, weekStart } from './habitTracking'
import { fetchHabits, saveHabit } from './habitsSlice'
import useHabitPaceAdvice from './useHabitPaceAdvice'

const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' })
const weekLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const asDate = (date) => new Date(`${date}T00:00:00Z`)
const arrow = 'grid size-9 place-items-center rounded-full border border-soft hover:bg-current/5'
const primaryButton = 'inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-xs font-semibold text-white hover:brightness-95 disabled:opacity-50'

export default function Habits() {
  const dispatch = useDispatch()
  const { items, chunks, intention, hasGuidanceContext, today, timezone, month, week, loadId, pending, checkIns, error } = useSelector((state) => state.habits)
  const { habitCelebration, celebrateHabit } = useOutletContext()
  const userId = useSelector((state) => state.auth.user?.id)
  const [period, setPeriod] = useState('month')
  const [browsedDate, setBrowsedDate] = useState(null)
  const [editor, setEditor] = useState(null)
  const [log, setLog] = useState(null)
  const [showIntention, setShowIntention] = useState(false)
  const [showCoaching, setShowCoaching] = useState(false)
  const [actionError, setActionError] = useState(null)
  const lastRange = useRef(Symbol())
  const weekly = period === 'week'
  const anchor = browsedDate ?? today
  const currentRange = today && (weekly ? weekStart(today) : today.slice(0, 7))
  const selectedRange = anchor && (weekly ? weekStart(anchor) : anchor.slice(0, 7))
  const requestedRange = weekly || browsedDate ? selectedRange : null
  const ready = selectedRange && (weekly ? week : month) === selectedRange
  const busy = Boolean(loadId || pending)
  const writing = Boolean(pending || Object.keys(checkIns).length)

  useEffect(() => {
    if (writing || lastRange.current === requestedRange) return
    lastRange.current = requestedRange
    dispatch(fetchHabits(requestedRange))
  }, [dispatch, requestedRange, writing])
  useEffect(() => {
    if (!today || !timezone) return
    const calendar = new Intl.DateTimeFormat('en', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' })
    function refreshIfNewDay() {
      if (document.visibilityState !== 'visible') return
      const parts = Object.fromEntries(calendar.formatToParts(new Date()).map(({ type, value }) => [type, value]))
      const date = `${parts.year}-${parts.month}-${parts.day}`
      if (today !== date) dispatch(fetchHabits(weekly && !browsedDate ? weekStart(date) : requestedRange))
    }
    const timer = window.setInterval(refreshIfNewDay, 60000)
    document.addEventListener('visibilitychange', refreshIfNewDay)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshIfNewDay)
    }
  }, [dispatch, browsedDate, requestedRange, today, timezone, weekly])

  function changeRange(offset) {
    setBrowsedDate(weekly ? offsetDate(selectedRange, offset * 7) : `${offsetMonth(selectedRange, offset)}-01`)
  }

  const active = items.filter((habit) => !habit.archived_at)
  const archived = items.filter((habit) => habit.archived_at)
  const tracker = usePagination(active, 8)
  const archivedList = usePagination(archived, 8)
  const logHabit = items.find((habit) => habit.id === log?.id)
  const recentStarts = today ? active.filter((habit) => habit.starts_on >= offsetDate(today, -6)).length : 0
  const established = active.filter((habit) => habit.recent_completions_count >= 4 || habit.streak >= 3).length
  const paceTip = active.length >= 5 && recentStarts >= 4 && established < 3
  const coachingTip = useHabitPaceAdvice(userId, today, Boolean(ready && paceTip && hasGuidanceContext))

  async function changeHabit(input) {
    setActionError(null)
    const result = await dispatch(saveHabit(input))
    if (saveHabit.rejected.match(result)) setActionError(result.payload?.message ?? 'Could not save your change. Try again.')
  }

  function openCheckIn(habit, date, origin, addMore = false) {
    const { amount, target, unit } = habitProgress(habit, date)
    if (target === 1 && !unit && !addMore) {
      const next = amount >= target ? 0 : 1
      celebrateHabit({ previous: amount, amount: next, target }, origin)
      changeHabit({ id: habit.id, checkIn: { date, amount: next } })
      return
    }
    setLog({ id: habit.id, date, origin })
  }

  return <div className="mx-auto max-w-[1540px] px-4 pb-16 pt-8 sm:px-8 sm:pt-10">
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <h1 className="m-0 text-2xl font-semibold tracking-tight">Habits</h1>
        <SproutMascot reactionId={habitCelebration?.id} mood={habitCelebration ? (habitCelebration.large ? 'party' : 'happy') : 'idle'} />
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <button type="button" onClick={() => setShowCoaching(true)} className="min-h-10 rounded-lg border border-soft px-3 text-xs font-semibold hover:bg-current/5">
          Energy &amp; advice
        </button>
        <button type="button" onClick={() => setShowIntention(true)} aria-label={intention ? 'Edit habit goal' : 'Set habit goal'} title={intention ?? undefined}
          className="min-h-10 max-w-52 truncate rounded-lg border border-soft px-3 text-xs font-semibold hover:bg-current/5">
          {intention || 'Set habit goal'}
        </button>
        <button type="button" onClick={() => setEditor('new')} disabled={busy || !today} className={primaryButton}>
          <Icon name="plus" size={15} />Add habit
        </button>
      </div>
    </header>
    {ready && paceTip && <div className="mb-4 rounded-xl border border-soft bg-[#eaf0e8] px-4 py-3 text-sm">
      You’ve added several habits in a short time. Start with one or two that fit your week, then build from there.
      {coachingTip && <p className="mb-0 mt-2 text-xs" role="status"><strong>AI advice </strong>{coachingTip}</p>}
    </div>}
    {(error || actionError) && <div role="alert" className="mb-4 rounded-xl border border-soft bg-[#fff8f1] p-3 text-sm text-[#a34f43]">
      {error?.message ?? actionError}
      <button type="button" className="ml-3 underline" disabled={busy} onClick={() => { setActionError(null); dispatch(fetchHabits(requestedRange)) }}>Retry</button>
    </div>}
    <section className="rounded-2xl border border-soft bg-[#fffefb] p-3 sm:p-5" aria-label="Habit calendar">
      {selectedRange && <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-soft pb-3">
        <div className="inline-flex items-center gap-1">
          <button type="button" aria-label={`Previous ${period}`} disabled={writing} className={arrow}
            onClick={() => changeRange(-1)}><Icon name="left" /></button>
          <h2 aria-live="polite" className="m-0 min-w-32 px-1 text-center text-sm font-semibold">
            {weekly ? weekLabel.formatRange(asDate(selectedRange), asDate(offsetDate(selectedRange, 6)))
              : monthLabel.format(asDate(`${selectedRange}-01`))}
          </h2>
          <button type="button" aria-label={`Next ${period}`} disabled={writing} className={arrow}
            onClick={() => changeRange(1)}><Icon name="right" /></button>
        </div>
        {selectedRange !== currentRange && <button type="button" disabled={writing} onClick={() => setBrowsedDate(null)}
          className="min-h-8 rounded-lg px-2 text-xs font-medium text-[var(--primary)] hover:bg-current/5">This {period}</button>}
        <div className="ml-auto inline-flex gap-1 rounded-lg border border-soft p-1" role="group" aria-label="Tracker view">
          {[['week', 'Weekly'], ['month', 'Monthly']].map(([value, label]) => <button type="button" key={value}
            aria-pressed={period === value} disabled={writing} onClick={() => setPeriod(value)}
            className="min-h-8 rounded-md px-2 text-xs hover:bg-current/5 aria-pressed:bg-[#eaf0e8] aria-pressed:font-semibold">
            {label}
          </button>)}
        </div>
      </div>}
      {ready
        ? active.length > 0
          ? <>
            <HabitTrackerGrid habits={tracker.items} dates={weekly ? datesInWeek(week) : datesInMonth(month)} period={period}
              today={today} checkIns={checkIns} busy={busy} onLog={openCheckIn} onEdit={setEditor} />
            <Pagination {...tracker.controls} label="Habits" />
            <p className="mb-0 mt-3 text-xs text-muted">You can log missed check-ins on scheduled days, including the day before you added the habit.</p>
          </>
          : <p className="m-0 px-2 py-5 text-sm text-muted">Add a habit and choose the days it repeats.</p>
        : !error && <p role="status" className="m-0 px-2 py-5 text-sm text-muted">Loading habits…</p>}
    </section>
    {ready && archived.length > 0 && <details className="mt-4 rounded-xl border border-soft bg-[#fffefb] p-4">
      <summary className="cursor-pointer text-sm font-semibold">Archived · {archived.length}</summary>
      <ul className="mt-3 space-y-1">
        {archivedList.items.map((habit) => <li key={habit.id} style={habitColors(habit.color)} className="flex flex-wrap items-center gap-2 border-b border-soft py-2 text-sm last:border-b-0">
          <HabitSymbol symbol={habit.symbol} title={habit.title} />
          <span className="min-w-0 flex-1 break-words">{habit.title}</span>
          <span className="text-xs text-muted">{habit.completions_count} completed</span>
          <button type="button" onClick={() => changeHabit({ id: habit.id, archived: false })} disabled={busy}
            aria-label={`Restore ${habit.title}`} className="min-h-8 rounded-lg px-2 text-xs text-muted hover:bg-current/5">Restore</button>
        </li>)}
      </ul>
      <Pagination {...archivedList.controls} label="Archived habits" />
    </details>}
    {editor && <HabitDialog key={editor.id ?? 'new'} habit={editor === 'new' ? null : editor} chunks={chunks} busy={busy || Boolean(checkIns[editor.id])}
      period={period} onClose={() => setEditor(null)} />}
    {logHabit && <HabitProgressDialog key={`${log.id}-${log.date}`} habit={logHabit} date={log.date} busy={busy || Boolean(checkIns[log.id])}
      onClose={() => setLog(null)} onRecord={(progress) => celebrateHabit(progress, log.origin)} />}
    {showIntention && <HabitIntentionDialog intention={intention} onClose={() => setShowIntention(false)} />}
    {showCoaching && <HabitCoachingDialog onClose={() => setShowCoaching(false)}
      onSave={() => dispatch(fetchHabits(requestedRange))} />}
  </div>
}
