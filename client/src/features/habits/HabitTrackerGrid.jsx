import Icon from '../../components/ui/Icon'
import StreakFlame from '../../components/ui/StreakFlame'
import HabitSymbol from './HabitSymbol'
import { canLogHabitDate, habitColors, habitOccurs, habitProgress } from './habitTracking'

const weekdayLabel = new Intl.DateTimeFormat(undefined, { weekday: 'narrow', timeZone: 'UTC' })
const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeZone: 'UTC' })
const asDate = (date) => new Date(`${date}T00:00:00Z`)

export default function HabitTrackerGrid({ habits, dates, period, today, checkIns, busy, onLog, onEdit }) {
  return <div className="habit-grid-scroll overflow-x-auto pb-4" role="region" aria-label="Habit tracker" tabIndex={0}>
    <table className="habit-grid w-full text-xs">
      <thead>
        <tr>
          <th scope="col" className="habit-grid-label text-left text-muted">Habit</th>
          {dates.map((date) => <th scope="col" key={date} className="text-center font-medium" aria-label={dateLabel.format(asDate(date))}>
            <span className="block text-[10px] text-muted">{weekdayLabel.format(asDate(date))}</span>
            <span className={`mx-auto mt-1 grid size-6 place-items-center rounded-full ${date === today ? 'bg-[var(--primary)] text-white' : ''}`}
              aria-current={date === today ? 'date' : undefined}>{Number(date.slice(-2))}</span>
          </th>)}
          <th scope="col" className="px-2 text-muted">Goal</th>
          <th scope="col" className="px-2 text-muted">Achieved</th>
        </tr>
      </thead>
      <tbody>
        {habits.map((habit) => {
          const pending = checkIns[habit.id]
          const achieved = dates.filter((date) => {
            const { amount, target } = habitProgress(habit, date, pending)
            return amount >= target
          }).length
          const goal = (period === 'week' ? habit.weekly_goal : habit.monthly_goal)
            ?? dates.filter((date) => habitOccurs(habit, date) || habitProgress(habit, date, pending).amount > 0).length
          let streak = habit.streak ?? 0
          if (pending?.date === today && habitOccurs(habit, today)) {
            const { amount, target } = habitProgress(habit, today)
            streak = Math.max(0, streak + Number(pending.amount >= target) - Number(amount >= target))
          }
          return <tr key={habit.id} style={habitColors(habit.color)}>
            <th scope="row" className="habit-grid-label text-left font-medium">
              <button type="button" onClick={() => onEdit(habit)} disabled={busy}
                className="flex w-full items-center gap-2 rounded-lg text-left hover:underline" aria-label={`Edit ${habit.title}`}>
                <HabitSymbol symbol={habit.symbol} title={habit.title} animated={habit.animated} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold" title={habit.title}>{habit.title}</span>
                  {(habit.daily_target !== 1 || habit.unit) && <span className="block truncate text-[10px] text-muted">{habit.daily_target} {habit.unit ?? 'times'}</span>}
                  <span className="mt-0.5 flex items-center gap-1 text-[10px] text-muted" title="Consecutive scheduled days that reached the daily target">
                    <StreakFlame size={13} />{streak} streak
                  </span>
                </span>
              </button>
            </th>
            {dates.map((date) => {
              const { amount: progress, target, unit } = habitProgress(habit, date, pending)
              const scheduled = habitOccurs(habit, date) || progress > 0
              const editable = (canLogHabitDate(habit, date) || progress > 0) && date <= today
              const done = progress >= target
              const label = `${habit.title}, ${dateLabel.format(asDate(date))}, ${progress} of ${target}${unit ? ` ${unit}` : ''}`
              const unavailable = date < habit.starts_on ? 'Before this habit started' : !scheduled ? 'Unscheduled day' : 'Future day'
              return <td key={date} className="habit-grid-day text-center">
                {editable
                  ? <button type="button" title={label} aria-label={label} aria-pressed={done} aria-disabled={busy || Boolean(pending) || undefined}
                    onClick={(event) => { if (!busy && !pending) onLog(habit, date, event.currentTarget.getBoundingClientRect()) }}
                    className="habit-cell"
                    data-today={date === today || undefined} data-state={done ? 'done' : progress > 0 ? 'partial' : 'open'}>
                    {progress > target ? <span className="habit-cell-over" aria-hidden="true">+{Number((progress - target).toFixed(2))}</span>
                      : done ? <Icon name="check" size={16} strokeWidth={2.2} /> : progress > 0 ? <span>{progress}</span> : null}
                  </button>
                  : <span className="habit-cell" title={unavailable} data-today={scheduled && date === today || undefined} data-state={scheduled ? 'future' : 'off'}>
                    <span className="sr-only">{unavailable}</span>
                  </span>}
                {editable && done && target === 1 && !unit && <button type="button"
                  aria-label={`Log more for ${habit.title}, ${dateLabel.format(asDate(date))}`}
                  aria-disabled={busy || Boolean(pending) || undefined}
                  onClick={(event) => { if (!busy && !pending) onLog(habit, date, event.currentTarget.getBoundingClientRect(), true) }}
                  className="habit-grid-log-more"><Icon name="plus" size={10} strokeWidth={2.7} /></button>}
              </td>
            })}
            <td className="text-center tabular-nums text-muted">{goal}</td>
            <td className="text-center">
              <span className={`inline-grid min-w-8 place-items-center rounded-full px-1.5 py-1 font-semibold tabular-nums ${achieved >= goal && goal > 0 ? 'habit-goal-met' : 'bg-[#efeee7] text-muted'}`}>{achieved}</span>
            </td>
          </tr>
        })}
      </tbody>
    </table>
  </div>
}
