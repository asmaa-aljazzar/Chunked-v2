import { useEffect, useState } from 'react'
import { NavLink, Outlet, useOutletContext } from 'react-router'
import { useDispatch, useSelector } from 'react-redux'
import Icon from '../../components/ui/Icon'
import GoalDialog from './GoalDialog'
import GoalDetailsDialog from './GoalDetailsDialog'
import { fetchGoals, saveGoal } from './goalsSlice'
import { fetchDay, saveDayTask, selectCachedDay, clearDayMutationError } from '../day/daySlice'
import { localDateKey } from '../day/dayData'
import TaskDialog from '../day/components/TaskDialog'
import GoalTaskIdeasDialog from '../day/components/GoalTaskIdeasDialog'

export default function GoalsLayout() {
  const dispatch = useDispatch()
  const { celebrateGoal } = useOutletContext()
  const { items: goals, status, error, saving, saveError } = useSelector((state) => state.goals)
  const day = useSelector((state) => state.day)
  const [editing, setEditing] = useState(null)
  const [taskGoal, setTaskGoal] = useState(null)
  const [ideasGoal, setIdeasGoal] = useState(null)
  const [detailId, setDetailId] = useState(null)
  const [listVersion, setListVersion] = useState(0)
  const [today] = useState(() => localDateKey(new Date()))
  const busy = saving || day.mutationStatus === 'loading'
  useEffect(() => { dispatch(fetchGoals()); dispatch(selectCachedDay(today)); dispatch(fetchDay(today)) }, [dispatch, today])
  async function createTask(task) {
    const action = await dispatch(saveDayTask(task))
    if (saveDayTask.fulfilled.match(action)) setTaskGoal(null)
  }
  async function completeGoal(goal) {
    const action = await dispatch(saveGoal({ id: goal.id, completed_at: new Date().toISOString() }))
    if (saveGoal.fulfilled.match(action) && action.payload.completed_now) celebrateGoal(action.payload.title)
  }
  const counts = {
    active: goals.filter((goal) => !goal.is_archive && !goal.completed_at).length,
    completed: goals.filter((goal) => !goal.is_archive && goal.completed_at).length,
    archived: goals.filter((goal) => goal.is_archive).length,
  }
  const detailGoal = goals.find((goal) => goal.id === detailId)
  const context = { today, busy, listVersion, onEdit: (goal) => { setDetailId(null); setEditing(goal) },
    onDetails: (goal) => setDetailId(goal.id), onComplete: completeGoal,
    onTask: (goal) => { setDetailId(null); dispatch(clearDayMutationError()); setTaskGoal(goal) }, onIdeas: (goal) => { setDetailId(null); setIdeasGoal(goal) },
    onAdd: () => setEditing('new') }
  return <div className="mx-auto max-w-[1070px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10">
    <header className="mb-5 flex items-center justify-between gap-4"><h1 className="m-0 text-2xl font-semibold tracking-tight">Goals</h1><button type="button" onClick={() => setEditing('new')} disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#3f6e5d] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"><Icon name="plus" size={15} />Add goal</button></header>
    <nav aria-label="Goal sections" className="mb-5 flex flex-wrap gap-2">{[
      { to: '/goals', label: 'In progress', count: counts.active }, { to: '/goals/completed', label: 'Completed', count: counts.completed }, { to: '/goals/archived', label: 'Archived', count: counts.archived },
    ].map((item) => <NavLink key={item.to} to={item.to} end className={({ isActive }) => `inline-flex min-h-10 items-center gap-2 border-b-2 px-3 py-2 text-xs font-medium no-underline ${isActive ? 'border-[#3f6e5d] text-[#253a30]' : 'border-transparent text-muted hover:border-[#c8d6c6] hover:text-[#3f6e5d]'}`}>{item.label}<span className="text-[10px] tabular-nums text-muted">{item.count}</span></NavLink>)}</nav>
    {(error || saveError || day.mutationError) && <p role="alert" className="mb-4 rounded-xl bg-[#f4ece4] p-3 text-xs text-[#a34f43]">{error?.message ?? saveError?.message ?? day.mutationError?.message}{status === 'error' && <button type="button" onClick={() => dispatch(fetchGoals())} className="ml-2 underline">Retry</button>}</p>}
    {status === 'loading' && goals.length === 0 ? <p role="status" className="text-sm text-muted">Loading your goals…</p> : <Outlet context={context} />}
    {detailGoal && <GoalDetailsDialog key={detailGoal.id} goal={detailGoal} busy={busy} onClose={() => setDetailId(null)} onEdit={context.onEdit} onTask={context.onTask} onIdeas={context.onIdeas} />}
    {editing && <GoalDialog key={editing.id ?? 'new'} goal={editing === 'new' ? null : editing} onClose={() => { setEditing(null); setListVersion((value) => value + 1) }} />}
    {taskGoal && <TaskDialog initialGoalId={taskGoal.id} chunks={day.activeDayStructure?.chunks ?? []} date={today} onClose={() => { if (!busy) setTaskGoal(null) }} onSave={createTask} isSaving={day.mutationStatus === 'loading'} error={day.mutationError} />}
    {ideasGoal && <GoalTaskIdeasDialog date={today} initialGoalId={ideasGoal.id} onClose={() => setIdeasGoal(null)} />}
  </div>
}
