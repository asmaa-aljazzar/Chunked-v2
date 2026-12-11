import { longDate } from '../dayData'
import './DayHero.css'

export default function DayHero({ date, completedCount, taskCount, loading = false, settled, celebrationId, sign, mascot, unassignedCount, showingUnassigned, onSelectUnassigned }) {
  const allDone = taskCount > 0 && completedCount === taskCount
  const complete = !loading && settled && allDone
  const progress = allDone ? 100 : taskCount ? Math.min(99, Math.round((completedCount / taskCount) * 100)) : 0
  return <section className={`relative mt-5 grid items-center gap-3 border-b border-soft pb-4 sm:grid-cols-[minmax(0,1fr)_220px] ${sign ? 'lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]' : ''}`}>
    <div className="flex min-w-0 items-center gap-2 sm:col-start-1 sm:row-start-1">
      {mascot}
      <div className="min-w-0">
        <h1 className="m-0 text-lg font-semibold">{longDate(date)}</h1>
        <p className="mb-0 mt-1 min-h-4 text-xs text-muted">{!loading && `All tasks: ${taskCount} / Completed: ${completedCount} / Remaining: ${taskCount - completedCount}`}</p>
      </div>
    </div>
    {sign && <div className="min-w-0 justify-self-center sm:col-span-2 sm:row-start-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">{sign}</div>}
    <div className={`grid w-full justify-self-end gap-1 sm:col-start-2 sm:row-start-1 sm:max-w-[220px] ${sign ? 'lg:col-start-3' : ''}`}>
      <div role="progressbar" aria-label="Task completion for this date" aria-busy={loading} aria-valuenow={loading ? undefined : progress} aria-valuemin={0} aria-valuemax={100} className="relative flex h-4 w-full items-center">
        <div className={`ms-1.5 h-1.5 flex-1 overflow-hidden rounded-full bg-[#53715f]/15 ${complete ? 'day-progress-complete' : ''}`}>
          <div className="h-full rounded-full bg-[#52755b] transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${loading ? 0 : progress}%` }} />
          {complete && celebrationId && <span className="day-progress-shine" key={celebrationId} aria-hidden="true" />}
        </div>
        <span aria-hidden="true" className="absolute start-0 size-3 rounded-full border-2 border-[#f6f5eb] bg-[#52755b] ring-1 ring-[#52755b]/35" />
      </div>
      {onSelectUnassigned && <button type="button" aria-pressed={showingUnassigned} onClick={onSelectUnassigned}
        className="justify-self-end rounded-lg px-2 py-1 text-xs font-medium text-[#345a47] hover:bg-[#eaf0e8] active:bg-[#dedfcd] aria-pressed:bg-[#eaf0e8]">
        {loading ? 'Unassigned tasks' : `You have ${unassignedCount} unassigned ${unassignedCount === 1 ? 'task' : 'tasks'}`}
      </button>}
    </div>
  </section>
}
