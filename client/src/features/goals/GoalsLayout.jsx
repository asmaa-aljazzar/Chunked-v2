import { useEffect, useState } from 'react'
import { NavLink, Outlet, useOutletContext } from 'react-router'
import { useDispatch, useSelector } from 'react-redux'
import Icon from '../../components/ui/Icon'
import PageLoading from '../../components/ui/PageLoading'
import CollapsedSidebarStreak from '../../components/user/CollapsedSidebarStreak'
import SproutMascot from '../../components/user/SproutMascot'
import GoalDialog from './GoalDialog'
import GoalDetailsDialog from './GoalDetailsDialog'
import GoalDeleteDialog from './GoalDeleteDialog'
import { clearGoalSaveError, deleteGoal, fetchGoals, saveGoal } from './goalsSlice'
import { fetchDay, saveDayTask, selectCachedDay, clearDayMutationError, syncGoalDeletedTasks } from '../day/daySlice'
import { localDateKey } from '../day/dayData'
import TaskDialog from '../day/components/TaskDialog'
import GoalTaskIdeasDialog from '../day/components/GoalTaskIdeasDialog'

export default function GoalsLayout() {
  const dispatch = useDispatch()
  const { celebrateGoal, goalCelebration } = useOutletContext()
  const { items: goals, status, error, saving, saveError } = useSelector((state) => state.goals)
  const day = useSelector((state) => state.day)
  const [editing, setEditing] = useState(null)
  const [taskGoal, setTaskGoal] = useState(null)
  const [ideasGoal, setIdeasGoal] = useState(null)
  const [detailId, setDetailId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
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
  async function removeGoal(input) {
    const action = await dispatch(deleteGoal(input))
    if (deleteGoal.fulfilled.match(action)) {
      dispatch(syncGoalDeletedTasks(action.payload.tasks))
      setDetailId(null)
      setDeleteTarget(null)
    }
  }
  const counts = {
    active: goals.filter((goal) => !goal.is_archive && !goal.completed_at).length,
    completed: goals.filter((goal) => !goal.is_archive && goal.completed_at).length,
    archived: goals.filter((goal) => goal.is_archive).length,
  }
  const detailGoal = goals.find((goal) => goal.id === detailId)
  const context = { today, busy, listVersion, onEdit: (goal) => { setDetailId(null); setEditing(goal) },
    onDetails: (goal) => setDetailId(goal.id), onComplete: completeGoal,
    onDelete: (goal) => { dispatch(clearGoalSaveError()); setDeleteTarget(goal) },
    onTask: (goal) => { setDetailId(null); dispatch(clearDayMutationError()); setTaskGoal(goal) }, onIdeas: (goal) => { setDetailId(null); setIdeasGoal(goal) },
    onAdd: () => setEditing('new') }
  return <div className="mx-auto max-w-[1070px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10">
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="m-0 text-2xl font-semibold tracking-tight">Goals</h1>
        <CollapsedSidebarStreak />
        <SproutMascot reactionId={goalCelebration?.id} mood={goalCelebration ? 'party' : 'idle'} />
      </div>
      <button type="button" onClick={() => setEditing('new')} disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--theme-on-primary)] disabled:opacity-50"><Icon name="plus" size={15} />Add goal</button>
    </header>
    <nav aria-label="Goal sections" className="mb-5 flex flex-wrap gap-2">{[
      { to: '/goals', label: 'In progress', count: counts.active }, { to: '/goals/completed', label: 'Completed', count: counts.completed }, { to: '/goals/archived', label: 'Archived', count: counts.archived },
    ].map((item) => <NavLink key={item.to} to={item.to} end className={({ isActive }) => `inline-flex min-h-10 items-center gap-2 border-b-2 px-3 py-2 text-xs font-medium no-underline ${isActive ? 'border-[var(--primary)] text-[var(--theme-text)]' : 'border-transparent text-muted hover:border-[var(--theme-control-border)] hover:text-[var(--primary)]'}`}>{item.label}<span className="text-[10px] tabular-nums text-muted">{item.count}</span></NavLink>)}</nav>
    {(error || saveError || day.mutationError) && <p role="alert" className="mb-4 rounded-xl bg-[var(--theme-danger-tint)] p-3 text-xs text-[var(--theme-danger)]">{error?.message ?? saveError?.message ?? day.mutationError?.message}{status === 'error' && <button type="button" onClick={() => dispatch(fetchGoals())} className="ml-2 underline">Retry</button>}</p>}
    {status === 'loading' && goals.length === 0 ? <PageLoading label="Loading your goals" compact /> : <Outlet context={context} />}
    {detailGoal && <GoalDetailsDialog key={detailGoal.id} goal={detailGoal} busy={busy} onClose={() => setDetailId(null)} onEdit={context.onEdit} onTask={context.onTask} onIdeas={context.onIdeas} onComplete={completeGoal} onDelete={context.onDelete} />}
    {editing && <GoalDialog key={editing.id ?? 'new'} goal={editing === 'new' ? null : editing} onClose={() => { setEditing(null); setListVersion((value) => value + 1) }} />}
    {taskGoal && <TaskDialog initialGoalId={taskGoal.id} chunks={day.activeDayStructure?.chunks ?? []} date={today} onClose={() => { if (!busy) setTaskGoal(null) }} onSave={createTask} isSaving={day.mutationStatus === 'loading'} error={day.mutationError} />}
    {ideasGoal && <GoalTaskIdeasDialog date={today} initialGoalId={ideasGoal.id} onClose={() => setIdeasGoal(null)} />}
    {deleteTarget && <GoalDeleteDialog goal={deleteTarget} goals={goals} busy={saving} error={saveError}
      onCancel={() => { setDeleteTarget(null); dispatch(clearGoalSaveError()) }} onDelete={removeGoal} />}
  </div>
}
