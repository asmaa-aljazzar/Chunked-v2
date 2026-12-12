import { useEffect } from 'react'
import { Link } from 'react-router'
import { useDispatch, useSelector } from 'react-redux'
import Select from '../../components/ui/Select'
import { fetchGoals } from './goalsSlice'

export default function GoalSelect({ value, onChange, required = false, disabled = false, error, emptyLabel = 'No goal' }) {
  const dispatch = useDispatch()
  const { items, status } = useSelector((state) => state.goals)
  useEffect(() => {
    if (status === 'idle') dispatch(fetchGoals())
  }, [dispatch, status])
  const available = items.filter((goal) => (!goal.is_archive && !goal.completed_at) || String(goal.id) === String(value))
  return <div>
    <label className="block text-xs font-semibold text-[var(--theme-text)]">Goal {!required && <span className="font-normal text-muted">(optional)</span>}
      <Select name="goal_id" value={value} onChange={onChange} required={required} disabled={disabled || status === 'loading'} className="mt-2" aria-invalid={Boolean(error)}>
        <option value="">{status === 'loading' ? 'Loading goals…' : required ? 'Choose a goal' : emptyLabel}</option>
        {available.map((goal) => <option key={goal.id} value={goal.id}>{goal.title}{goal.is_archive ? ' (archived)' : goal.completed_at ? ' (completed)' : ''}</option>)}
      </Select>
    </label>
    {error && <p role="alert" className="mt-1 text-xs text-[var(--theme-danger)]">{error}</p>}
    {status === 'error' ? <button type="button" onClick={() => dispatch(fetchGoals())} className="mt-2 text-xs text-[var(--theme-danger)] underline">Could not load goals. Retry</button>
      : status === 'ready' && available.length === 0 && <p className="mt-2 text-[11px] text-muted">No active goals yet. You can <Link to="/goals" className="text-[var(--primary)] underline">add a goal</Link> anytime.</p>}
  </div>
}
