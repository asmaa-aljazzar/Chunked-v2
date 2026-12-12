import Select from '../../components/ui/Select'
import { defaultFilters } from './goalFiltering'

export default function GoalFilters({ value, onChange, includeDates = false, dateLabel = 'Date', count }) {
  const set = (key) => (event) => onChange({ ...value, [key]: event.target.value })
  return <section aria-label="Goal filters" className="mb-5 rounded-2xl border border-soft bg-[var(--theme-surface)] p-4">
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <label className="block text-[11px] font-semibold">Search goals<input type="search" value={value.query} onChange={set('query')} placeholder="Search by title or note" className="mt-2 min-h-11 w-full rounded-xl border border-soft bg-[var(--theme-surface)] px-3 text-xs font-normal" /></label>
      <label className="block text-[11px] font-semibold">Linked tasks<Select value={value.taskFilter} onChange={set('taskFilter')} className="mt-2"><option value="all">All goals</option><option value="linked">With linked tasks</option><option value="unlinked">Without linked tasks</option><option value="unfinished">With unfinished tasks</option></Select></label>
      <label className="block text-[11px] font-semibold">Sort by<Select value={value.sort} onChange={set('sort')} className="mt-2"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title">Title A-Z</option></Select></label>
    </div>
    {includeDates && <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="block text-[11px] font-semibold">{dateLabel} from<input type="date" value={value.from} max={value.to || undefined} onChange={set('from')} className="mt-2 min-h-11 w-full rounded-xl border border-soft bg-[var(--theme-surface)] px-3 text-xs font-normal" /></label><label className="block text-[11px] font-semibold">{dateLabel} to<input type="date" value={value.to} min={value.from || undefined} onChange={set('to')} className="mt-2 min-h-11 w-full rounded-xl border border-soft bg-[var(--theme-surface)] px-3 text-xs font-normal" /></label></div>}
    <div className="mt-3 flex items-center justify-between gap-3"><span role="status" className="text-[11px] text-muted">{count} {count === 1 ? 'goal' : 'goals'} found</span><button type="button" onClick={() => onChange({ ...defaultFilters })} className="min-h-9 rounded-lg px-2 text-[11px] font-medium text-[var(--primary)] hover:bg-[var(--theme-tint)]">Clear filters</button></div>
  </section>
}
