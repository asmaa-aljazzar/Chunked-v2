import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { Link, useOutletContext, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import Modal from '../../components/ui/Modal'
import DayChunkSelector from './components/DayChunkSelector'
import DayDateNavigation from './components/DayDateNavigation'
import DayHero from './components/DayHero'
import DayReminder from './components/DayReminder'
import { DaySprout } from '../../components/user/SproutMascot'
import FocusChunkPanel from './components/FocusChunkPanel'
import TaskDialog from './components/TaskDialog'
import TaskReviewDialog from './components/TaskReviewDialog'
import DayTaskReviewDialog from './components/DayTaskReviewDialog'
import OverdueSign from './components/OverdueSign'
import ChunkEditorDialog from './components/ChunkEditorDialog'
import ChunkSuggestionDialog from './components/ChunkSuggestionDialog'
import DayRhythmsDialog from './components/DayRhythmsDialog'
import GoalTaskIdeasDialog from './components/GoalTaskIdeasDialog'
import { fetchHabits } from '../habits/habitsSlice'
import { habitOccurs, habitProgress } from '../habits/habitTracking'
import { localDateKey, readDateKey, shiftedDate } from './dayData'
import { chunkAtTime } from './chunkTimes'
import { chooseDayStructure, clearCompletionError, clearDayMutationError, deleteDayRhythm, deleteDayTask, fetchDay, reviewDayTasks, saveDayTask, saveDayChunks, selectCachedDay, setDayTaskCompletion, setTaskChecklistCompletion } from './daySlice'
import useCurrentChunk from './hooks/useCurrentChunk'

const empty = []
const unassignedChunk = 'unassigned'
const allTasksView = 'all'
const reviewButton = 'rounded-full border border-soft px-3 py-1.5 text-xs hover:bg-current/5'

function scheduledHabitChunk(habit, chunks) {
  if (chunks.some(({ id }) => id === habit.chunk_id)) return habit.chunk_id
  if (!habit.planned_time) return null
  const [hours, minutes] = habit.planned_time.split(':').map(Number)
  return chunkAtTime(chunks, hours * 60 + minutes).currentChunk?.id ?? null
}

function readDismissal(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

export default function Day() {
  const dispatch = useDispatch()
  const store = useStore()
  const { celebrateActivity, celebrateTask, celebrateDay, playSound, activity, navPosition = 'sidebar' } = useOutletContext()
  const { activeDayStructure, dayStructures, rhythmTemplates, tasks, overdueDate, overdueTasks, unscheduledTasks, loadedDate, initialized, tasksStatus, error, mutationStatus, mutationError, pendingCompletions, completionError } = useSelector((state) => state.day)
  const userId = useSelector((state) => state.auth.user?.id)
  const dismissalKey = `chunked:overdue-dismissal:${userId}`
  const [dismissal, setDismissal] = useState(() => readDismissal(dismissalKey))
  const chunks = activeDayStructure?.chunks ?? empty
  const { currentChunk, previousChunk, previousDate, today, now } = useCurrentChunk(chunks)
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedDate = readDateKey(searchParams.get('date')) ?? today
  const reviewOrigin = searchParams.get('from')
  const reviewDate = readDateKey(searchParams.get('reviewDate')) ?? undefined
  const selectedMonth = selectedDate.slice(0, 7)
  const { items: trackedHabits, today: habitToday, month: habitMonth, error: habitsError, pending: pendingHabit, checkIns } = useSelector((state) => state.habits)
  const pendingHabitSave = Boolean(pendingHabit || Object.keys(checkIns).length)
  const lastHabitLoad = useRef(null)
  const isToday = selectedDate === today
  const refresh = isToday ? now : null
  const [focusChunkId, setFocusChunkId] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [taskFormChunkId, setTaskFormChunkId] = useState(null)
  const [reviewTask, setReviewTask] = useState(null)
  const [otherReview, setOtherReview] = useState(null)
  const showingOverdueReview = isToday && searchParams.get('review') === 'overdue'
  const dayReview = showingOverdueReview ? { kind: 'overdue' } : isToday ? otherReview : null
  const [showRhythms, setShowRhythms] = useState(false)
  const [editingRhythmId, setEditingRhythmId] = useState(null)
  const [suggestingRhythm, setSuggestingRhythm] = useState(false)
  const [newRhythmDraft, setNewRhythmDraft] = useState(null)
  const editingRhythm = newRhythmDraft ?? dayStructures.find(({ id }) => id === editingRhythmId)
  const editingTemplate = editingRhythm && rhythmTemplates.find((template) =>
    template.key === editingRhythm.type || (editingRhythm.type === 'custom' && template.name === editingRhythm.name))
  const [ideaDestination, setIdeaDestination] = useState(null)
  const [celebration, setCelebration] = useState(null)
  const [shiningTaskId, setShiningTaskId] = useState(null)
  const shineTimer = useRef(null)
  const [sproutReaction, setSproutReaction] = useState(null)
  const [futureTaskPrompt, setFutureTaskPrompt] = useState(null)
  const movingFutureTask = Boolean(futureTaskPrompt && pendingCompletions[futureTaskPrompt.id])
  const isSaving = mutationStatus === 'loading'

  useEffect(() => {
    const key = `${today}/${selectedMonth}`
    if (pendingHabitSave || lastHabitLoad.current === key) return
    lastHabitLoad.current = key
    dispatch(fetchHabits(selectedMonth))
  }, [dispatch, selectedMonth, today, pendingHabitSave])
  useEffect(() => { dispatch(selectCachedDay(selectedDate)) }, [dispatch, selectedDate])
  useEffect(() => () => window.clearTimeout(shineTimer.current), [])

  useEffect(() => {
    if (isSaving) return
    const request = dispatch(fetchDay(selectedDate))
    return () => request.abort()
  }, [dispatch, isSaving, selectedDate, refresh])

  const tasksLoading = tasksStatus === 'loading' || loadedDate !== selectedDate
  const todayTasks = tasks.filter((task) => task.plannedDate === selectedDate).map((task) => {
    const chunkId = chunks.some((chunk) => chunk.id === task.chunkId) ? task.chunkId : null
    const completion = pendingCompletions[task.id]
    const pendingSteps = completion?.steps
    const checklistItems = pendingSteps ? task.checklistItems.map((item) => pendingSteps[item.id]
      ? { ...item, completedAt: pendingSteps[item.id].completedAt } : item) : task.checklistItems
    const completedAt = pendingSteps
      ? checklistItems.every((item) => item.completedAt) ? task.completedAt ?? checklistItems.at(-1)?.completedAt ?? null : null
      : completion ? completion.completedAt : task.completedAt
    return {
      ...task, chunkId,
      completedAt, checklistItems, pendingSteps,
      completionPending: Boolean(completion),
    }
  })
  const focusChunk = chunks.find((chunk) => String(chunk.id) === String(focusChunkId)) ?? (isToday ? currentChunk : null) ?? chunks[0]
  const unassignedTasks = todayTasks.filter((task) => task.chunkId === null)
  const showingAll = focusChunkId === allTasksView
  const showingUnassigned = !showingAll && (focusChunkId === unassignedChunk || (initialized && !focusChunk))
  const focusTasks = showingAll ? todayTasks : showingUnassigned ? unassignedTasks : todayTasks.filter((task) => task.chunkId === focusChunk?.id)
  const dayHabits = habitMonth === selectedMonth ? trackedHabits
    .filter((habit) => habit.add_to_day && !habit.archived_at && (habitOccurs(habit, selectedDate) || habitProgress(habit, selectedDate).amount > 0))
    .map((habit) => {
      const { amount, target } = habitProgress(habit, selectedDate, checkIns[habit.id])
      return { ...habit, chunkId: scheduledHabitChunk(habit, chunks), completed: amount >= target }
    })
    .sort((a, b) => (a.planned_time ?? '24:00').localeCompare(b.planned_time ?? '24:00')) : []
  const focusHabits = showingAll ? dayHabits : dayHabits.filter(({ chunkId }) => chunkId === (showingUnassigned ? null : focusChunk?.id))
  function selectChunk(chunkId) {
    const currentChunkId = showingAll ? allTasksView : showingUnassigned ? unassignedChunk : focusChunk?.id ?? null
    if (String(chunkId) !== String(currentChunkId)) playSound('page-turn')
    setFocusChunkId(chunkId)
  }
  const selectUnassigned = () => selectChunk(unassignedChunk)
  const completedCount = todayTasks.filter((task) => task.completedAt).length
  const overdue = overdueDate === today ? overdueTasks : empty
  const dismissedIds = dismissal?.date === today && Array.isArray(dismissal.ids) ? dismissal.ids : empty
  const showOverdue = overdue.some(({ id }) => !dismissedIds.includes(id))
  function unfinishedInChunk(chunkId, date) {
    if (chunkId == null) return empty
    return (date === today ? todayTasks : overdue).filter((task) => (
      task.plannedDate === date && task.chunkId === chunkId && !task.completedAt
    ))
  }
  const previousTasks = unfinishedInChunk(previousChunk?.id, previousDate)
  const reviewTitle = { overdue: 'Overdue tasks', previous: 'Previous chunk', unscheduled: 'Unscheduled tasks' }

  function changeDate(amount) {
    const nextDate = shiftedDate(selectedDate, amount)
    setCelebration(null)
    setSproutReaction(null)
    setSearchParams((params) => {
      const next = new URLSearchParams(params)
      if (nextDate === today) next.delete('date')
      else next.set('date', nextDate)
      return next
    })
  }

  function dismissOverdue() {
    const value = { date: today, ids: overdue.map(({ id }) => id) }
    setDismissal(value)
    try {
      localStorage.setItem(dismissalKey, JSON.stringify(value))
    } catch {
      // Dismissal still works for this visit when storage is unavailable.
    }
  }

  function openDayReview(review) {
    dispatch(clearDayMutationError())
    if (review === 'overdue') {
      setSearchParams({ review: 'overdue' })
      return
    }
    setOtherReview({ kind: review, chunkId: previousChunk?.id, date: previousDate })
  }

  function closeDayReview() {
    if (showingOverdueReview) setSearchParams({}, { replace: true })
    setOtherReview(null)
    dispatch(clearDayMutationError())
  }

  async function applyReview(changes) {
    const result = await dispatch(reviewDayTasks(changes))
    if (reviewDayTasks.fulfilled.match(result) && changes.some(({ markDone }) => markDone)) {
      celebrateActivity(today, activity?.completed_today)
    }
    return reviewDayTasks.fulfilled.match(result)
  }

  async function togglePin(task) {
    const changes = task.pinned ? { pinned: false } : { pinned: true, plannedDate: today, chunkId: task.chunkId }
    const result = await dispatch(saveDayTask({ id: task.id, ...changes }))
    if (saveDayTask.fulfilled.match(result)) setReviewTask(null)
  }

  async function saveChunks(chunksToSave, name) {
    if (newRhythmDraft) {
      const result = await dispatch(chooseDayStructure({ name, chunks: chunksToSave }))
      if (chooseDayStructure.fulfilled.match(result)) setNewRhythmDraft(null)
      return
    }
    const result = await dispatch(saveDayChunks({ structureId: editingRhythm.id, chunks: chunksToSave }))
    if (saveDayChunks.fulfilled.match(result)) setEditingRhythmId(null)
  }

  function closeChunkEditor() {
    if (isSaving) return
    setEditingRhythmId(null)
    setNewRhythmDraft(null)
    dispatch(clearDayMutationError())
  }

  function openRhythms() {
    dispatch(clearDayMutationError())
    setShowRhythms(true)
  }

  function openTaskForm(task = null, initialChunkId = undefined) {
    dispatch(clearDayMutationError())
    setEditingTask(task)
    setTaskFormChunkId(selectedDate === localDateKey(new Date()) ? (initialChunkId === undefined ? (focusChunk?.id ?? null) : initialChunkId) : null)
    setShowAdd(!task)
  }

  function closeTaskForm() {
    if (isSaving) return
    setShowAdd(false)
    setEditingTask(null)
    dispatch(clearDayMutationError())
  }

  async function toggleTask(task, moveToToday = false) {
    const completedAt = task.completedAt ? null : new Date().toISOString()
    if (completedAt && task.plannedDate > today && !moveToToday) {
      dispatch(clearCompletionError())
      setFutureTaskPrompt(task)
      return
    }
    if (!completedAt) setCelebration(null)
    const request = dispatch(setDayTaskCompletion({ id: task.id, completedAt, plannedDate: moveToToday ? today : undefined }))
    if (completedAt && store.getState().day.pendingCompletions[task.id]?.requestId === request.requestId) playSound('task-complete')
    const result = await request
    if (!setDayTaskCompletion.fulfilled.match(result) || !completedAt) return
    const date = result.payload.plannedDate
    shineTask(task.id)
    celebrateActivity(date, activity?.completed_today)
    celebrateTask(date)

    if (moveToToday) {
      setFutureTaskPrompt(null)
      const { chunkId, chunkName } = result.payload
      const name = chunks.find((chunk) => chunk.id === chunkId)?.name ?? chunkName
      toast.success(chunkId == null ? 'Completed today and kept unassigned.' : `Completed today in ${name || 'the same chunk'}.`)
    }

    const day = store.getState().day
    if (day.loadedDate !== date) return

    const allDone = day.tasks.length > 0 && day.tasks.every((item) => item.completedAt && !day.pendingCompletions[item.id])
    setSproutReaction({ date, id: result.meta.requestId, mood: allDone ? 'party' : 'happy' })
    if (allDone) {
      setCelebration({ date, id: result.meta.requestId })
      if (date === today) celebrateDay()
    }
  }

  async function toggleChecklist(task, checklistItem, completed) {
    const request = dispatch(setTaskChecklistCompletion({
      taskId: task.id, itemId: checklistItem.id, completed,
      completedAt: completed ? new Date().toISOString() : null,
    }))
    if (completed && store.getState().day.pendingCompletions[task.id]?.steps?.[checklistItem.id]?.requestId === request.requestId) playSound('task-complete')
    const result = await request
    if (!setTaskChecklistCompletion.fulfilled.match(result)) {
      if (!result.meta.condition) toast.error(result.payload?.message ?? 'Could not save this step. Try again.')
      return
    }
    const updatedTask = result.payload
    if (completed && updatedTask.completedAt && !store.getState().day.pendingCompletions[task.id]) {
      shineTask(task.id)
      celebrateActivity(updatedTask.plannedDate, activity?.completed_today)
      celebrateTask(updatedTask.plannedDate)
      const currentDay = store.getState().day
      if (currentDay.loadedDate !== updatedTask.plannedDate) return
      const allDone = currentDay.tasks.length > 0 && currentDay.tasks.every((item) => item.completedAt && !currentDay.pendingCompletions[item.id])
      setSproutReaction({ date: updatedTask.plannedDate, id: result.meta.requestId, mood: allDone ? 'party' : 'happy' })
      if (allDone) {
        setCelebration({ date: updatedTask.plannedDate, id: result.meta.requestId })
        if (updatedTask.plannedDate === today) celebrateDay()
      }
    }
  }

  function shineTask(id) {
    window.clearTimeout(shineTimer.current)
    setShiningTaskId(id)
    shineTimer.current = window.setTimeout(() => setShiningTaskId(null), 950)
  }

  function closeFutureTaskPrompt() {
    if (movingFutureTask) return
    setFutureTaskPrompt(null)
    dispatch(clearCompletionError())
  }

  function duplicateTask(task) {
    dispatch(saveDayTask({
      title: task.title,
      description: task.description,
      plannedDate: task.plannedDate,
      chunkId: task.chunkId,
      priority: task.priority,
      goalId: task.goalId,
    }))
  }

  async function saveTask(task) {
    const result = await dispatch(saveDayTask(task))
    if (saveDayTask.fulfilled.match(result)) {
      setShowAdd(false)
      setEditingTask(null)
    }
  }

  async function removeTask(task) {
    const result = await dispatch(deleteDayTask(task.id))
    if (deleteDayTask.fulfilled.match(result)) setReviewTask(null)
  }

  async function removeTasks(selectedTasks) {
    const result = await dispatch(reviewDayTasks(selectedTasks.map(({ id }) => ({ id, delete: true }))))
    return reviewDayTasks.fulfilled.match(result)
  }

  async function moveTask(task, chunkId) {
    const result = await dispatch(saveDayTask({ id: task.id, chunkId }))
    if (saveDayTask.fulfilled.match(result)) setReviewTask(null)
  }

  async function applyTaskSuggestion(task, suggestion) {
    const changes = { id: task.id }
    if (Object.hasOwn(suggestion, 'chunk_id')) changes.chunkId = suggestion.chunk_id
    if (Object.hasOwn(suggestion, 'priority')) changes.priority = suggestion.priority
    const result = await dispatch(saveDayTask(changes))
    if (saveDayTask.fulfilled.match(result)) setReviewTask(null)
  }

  function openReview(task) {
    dispatch(clearDayMutationError())
    setReviewTask(task)
  }

  function closeReview() {
    if (isSaving) return
    setReviewTask(null)
    dispatch(clearDayMutationError())
  }

  return (
    <div data-day-planner className="mx-auto max-w-[1070px] px-5 pb-12 pt-6 sm:px-8 sm:pt-8 lg:py-4">
      {mutationError && !showAdd && !editingTask && !reviewTask && !showRhythms && !dayReview && <p role="alert" className="mb-4 rounded-xl border border-[var(--theme-danger-border)] bg-[var(--theme-danger-tint)] p-4 text-sm text-[var(--theme-danger)]">{mutationError.message}</p>}
      <fieldset disabled={isSaving} aria-busy={isSaving} className="m-0 min-w-0 border-0 p-0 disabled:opacity-75">
      {!isToday && (reviewOrigin === 'overdue' || reviewOrigin === 'all-overdue') && <Link
        to={reviewOrigin === 'all-overdue' ? `/day/overdue?date=${selectedDate}` : `/day?review=overdue&reviewDate=${selectedDate}`}
        className={`mb-4 inline-flex items-center gap-1 no-underline ${reviewButton}`}>Back to overdue review</Link>}
      <div className={`fade-up flex flex-wrap items-center gap-3 ${navPosition === 'top' ? 'justify-end' : 'justify-between'}`}>
        {navPosition !== 'top' && <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-2">
          <div className="mono flex shrink-0 items-center gap-2 text-[10px] uppercase tracking-[.15em] text-muted"><span className="size-1.5 rounded-full bg-[var(--theme-accent)]" />Day planner</div>
          <DayReminder />
        </div>}
        <DayDateNavigation date={selectedDate} onChange={changeDate} />
      </div>

      {initialized && !activeDayStructure && <section className="mt-5 rounded-[18px] border border-soft bg-[var(--theme-surface)] p-5">
        <h2 className="text-lg font-semibold">Day rhythm</h2>
        <button type="button" onClick={openRhythms} className="mt-3 rounded-full bg-[var(--primary)] px-4 py-2.5 text-xs font-semibold text-[var(--theme-on-primary)]">Choose a rhythm</button>
      </section>}

      <DayHero date={selectedDate} completedCount={completedCount} taskCount={todayTasks.length} loading={tasksLoading}
        plannerNote={navPosition === 'top'}
        unassignedCount={unassignedTasks.length} showingUnassigned={showingUnassigned} onSelectUnassigned={initialized ? selectUnassigned : undefined}
        mascot={isToday && focusChunk && <DaySprout key={`${userId}:${today}`} userId={userId} date={today}
          reaction={sproutReaction?.date === today ? sproutReaction : null} />}
        settled={!todayTasks.some((task) => task.completionPending)}
        celebrationId={celebration?.date === selectedDate ? celebration.id : undefined}
        sign={isToday && showOverdue && <OverdueSign count={overdue.length} onReview={() => openDayReview('overdue')} onDismiss={dismissOverdue} />} />

      {tasksStatus === 'failed' && <div className="mt-4 flex items-center gap-2 text-sm" role="alert">
        <span>{error}</span><button type="button" className={reviewButton} onClick={() => dispatch(fetchDay(selectedDate))}>Retry</button>
      </div>}
      {isToday && <div className="mt-2 flex flex-wrap items-end gap-2">
        {!showOverdue && overdue.length > 0 && <button type="button" className="rounded-full border border-[var(--theme-danger-border)] bg-[var(--theme-danger-tint)] px-3 py-1.5 text-xs font-semibold text-[var(--theme-danger)] hover:bg-[var(--theme-tint-strong)]" onClick={() => openDayReview('overdue')}>Review overdue tasks</button>}
        {previousTasks.length > 0 && <button type="button" className={reviewButton} onClick={() => openDayReview('previous')}>Previous chunk · {previousTasks.length} unfinished</button>}
        {overdueDate === today && unscheduledTasks.length > 0 && <button type="button" className={reviewButton} onClick={() => openDayReview('unscheduled')}>Unscheduled · {unscheduledTasks.length}</button>}
      </div>}

      <section className="mt-5 lg:mt-3" aria-label="Day tasks">
        {completionError && !futureTaskPrompt && <p role="alert" className="mb-3 text-sm text-[var(--theme-danger)]">{completionError}</p>}
        {habitsError && <p role="alert" className="mb-3 text-xs text-muted">{habitsError.message} <button type="button"
          onClick={() => dispatch(fetchHabits(selectedMonth))} className="underline">Retry</button></p>}
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_290px]">
          <aside className="min-w-0 lg:col-start-2 lg:row-start-1 lg:self-start">
            <DayChunkSelector key={activeDayStructure?.id ?? 'none'} rhythmName={activeDayStructure?.name} chunks={chunks} tasks={[...todayTasks, ...dayHabits]}
              focusChunkId={showingUnassigned || showingAll ? undefined : focusChunk?.id} currentChunkId={isToday ? currentChunk?.id : undefined}
              onSelect={selectChunk} loading={tasksLoading} initialized={initialized} onEdit={initialized ? openRhythms : undefined}
              showingUnassigned={showingUnassigned} onSelectUnassigned={selectUnassigned}
              showingAll={showingAll} onSelectAll={() => selectChunk(allTasksView)} />
          </aside>
          <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1">
          <FocusChunkPanel
            loading={tasksLoading}
            actionsDisabled={!initialized}
            key={`${selectedDate}-${showingAll ? allTasksView : showingUnassigned ? unassignedChunk : focusChunk?.id ?? 'none'}`}
            chunk={showingUnassigned || showingAll ? null : focusChunk}
            unassigned={showingUnassigned}
            all={showingAll}
            tasks={focusTasks}
            habits={focusHabits}
            date={selectedDate}
            habitToday={habitToday}
            onAddTask={() => openTaskForm(null, showingUnassigned || showingAll ? null : undefined)}
            onToggleTask={toggleTask}
            onToggleChecklist={toggleChecklist}
            shiningTaskId={shiningTaskId}
            onEditTask={openTaskForm}
            onReviewTask={openReview}
            onRemoveTask={removeTask}
            onRemoveTasks={removeTasks}
            onDuplicateTask={duplicateTask}
            onSuggestTask={() => setIdeaDestination({ chunk: showingUnassigned || showingAll ? null : focusChunk ?? null })}
          />
          </div>
        </div>
      </section>

      {(showAdd || editingTask) && <TaskDialog key={editingTask?.id ?? 'new-task'} chunks={chunks} date={selectedDate} task={editingTask} initialChunkId={taskFormChunkId} onClose={closeTaskForm} onSave={saveTask} isSaving={isSaving} error={mutationError} />}
      {futureTaskPrompt && <Modal title="Move task to today?" titleClassName="text-xl font-semibold" className="max-w-md"
        onClose={closeFutureTaskPrompt}>
        <p className="mt-3 text-sm text-muted">Move <strong>{futureTaskPrompt.title}</strong> to today, keep its chunk, and mark it complete?</p>
        {completionError && <p role="alert" className="mt-3 text-sm text-[var(--theme-danger)]">{completionError}</p>}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" className={reviewButton} disabled={movingFutureTask} onClick={closeFutureTaskPrompt}>Cancel</button>
          <button type="button" disabled={movingFutureTask} onClick={() => toggleTask(futureTaskPrompt, true)}
            className="min-h-9 rounded-lg bg-[var(--primary)] px-3 text-xs font-semibold text-[var(--theme-on-primary)] hover:bg-[var(--theme-ink)] disabled:opacity-50">{movingFutureTask ? 'Moving…' : 'Move and complete'}</button>
        </div>
      </Modal>}
      <TaskReviewDialog key={reviewTask?.id ?? 'no-task-review'} task={reviewTask} chunks={chunks} onClose={closeReview} onMove={moveTask} onRemove={removeTask} onUnassign={(task) => moveTask(task, null)} onApplySuggestion={(suggestion) => applyTaskSuggestion(reviewTask, suggestion)} onTogglePin={togglePin} isSaving={isSaving} error={mutationError} />
      {editingRhythm && <ChunkEditorDialog key={editingRhythm.id ?? 'new-rhythm'} structure={editingRhythm} template={editingTemplate} onClose={closeChunkEditor} onSave={saveChunks} isSaving={isSaving} error={mutationError} />}
      {suggestingRhythm && <ChunkSuggestionDialog chunks={empty} onClose={() => setSuggestingRhythm(false)} onApply={(chosen) => {
        setNewRhythmDraft({ id: null, name: '', chunks: chosen })
        setSuggestingRhythm(false)
      }} />}
      {showRhythms && !editingRhythm && !suggestingRhythm && <DayRhythmsDialog rhythms={dayStructures} templates={rhythmTemplates} activeId={activeDayStructure?.id}
        saving={isSaving} error={mutationError}
        onDelete={async (id) => deleteDayRhythm.fulfilled.match(await dispatch(deleteDayRhythm(id)))}
        onClearError={() => dispatch(clearDayMutationError())}
        onSuggest={() => { dispatch(clearDayMutationError()); setSuggestingRhythm(true) }}
        onCreate={() => {
          setShowRhythms(false)
          setNewRhythmDraft({ id: null, name: '', chunks: [] })
          dispatch(clearDayMutationError())
        }}
        onChoose={(choice) => dispatch(chooseDayStructure(choice))}
        onEdit={(id) => { dispatch(clearDayMutationError()); setEditingRhythmId(id) }}
        onClose={() => { setShowRhythms(false); dispatch(clearDayMutationError()) }} />}
      </fieldset>
      {dayReview && <DayTaskReviewDialog
        key={showingOverdueReview ? `overdue-${reviewDate ?? 'dates'}` : dayReview.kind}
        title={reviewTitle[dayReview.kind]}
        tasks={{ overdue, previous: unfinishedInChunk(dayReview.chunkId, dayReview.date), unscheduled: unscheduledTasks }[dayReview.kind]}
        chunks={chunks}
        currentChunk={currentChunk}
        today={today}
        overdueReview={showingOverdueReview}
        initialDate={showingOverdueReview ? reviewDate : undefined}
        onClose={closeDayReview}
        onApply={applyReview}
        saving={isSaving}
        error={mutationError}
      />}
      {ideaDestination && <GoalTaskIdeasDialog date={selectedDate} chunk={ideaDestination.chunk} onClose={() => setIdeaDestination(null)} />}
      {isSaving && <p role="status" className="mt-3 text-xs text-muted">Saving your changes…</p>}
    </div>
  )
}
