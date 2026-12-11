import TaskListBody from './TaskListBody'
import usePagination from '../../../hooks/usePagination'
import TaskRow from './TaskRow'
import TaskPanelActions from './TaskPanelActions'
import DayHabitRow from '../../habits/DayHabitRow'
import { timeRange } from '../dayData'

export default function FocusChunkPanel({ chunk, unassigned = false, tasks, habits = [], date, habitToday, onAddTask, onToggleTask, onEditTask, onReviewTask, onRemoveTask, onDuplicateTask, onSuggestTask, loading = false, actionsDisabled = false }) {
  const { items: visibleItems, controls } = usePagination([...habits.map((habit) => ({ habit })), ...tasks], 6)
  const name = unassigned ? 'Unassigned tasks' : chunk?.name ?? 'Chunk tasks'
  return <section aria-label="Selected chunk tasks" className="min-w-0 rounded-xl border border-soft bg-[#fffefb] p-4 sm:p-5">
    <header className="flex h-[6rem] flex-wrap items-center justify-between gap-3 border-b border-soft pb-3 sm:h-[4rem]">
      <div className="min-w-0"><h2 className="m-0 line-clamp-2 text-base font-semibold">{name}</h2><p className="mb-0 mt-1 min-h-4 text-[11px] text-muted">{[!loading && `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`, habits.length > 0 && `${habits.length} ${habits.length === 1 ? 'habit' : 'habits'}`, chunk?.startTime && chunk?.endTime && timeRange(chunk)].filter(Boolean).join(' / ')}</p></div>
      <TaskPanelActions onAdd={onAddTask} onSuggest={onSuggestTask} disabled={actionsDisabled} />
    </header>
    <TaskListBody key={chunk?.id ?? 'none'} controls={controls} label={chunk ? `${name} tasks` : name} loading={loading} scrollable>
      <div>{visibleItems.length ? visibleItems.map((item) => item.habit
        ? <DayHabitRow key={`habit-${item.habit.id}`} habit={item.habit} date={date} editable={Boolean(habitToday && date <= habitToday)} />
        : <TaskRow compact fixedHeight key={item.id} task={item} onToggle={() => onToggleTask(item)} onEdit={() => onEditTask(item)} onReview={() => onReviewTask(item)} onRemove={() => onRemoveTask(item)} onDuplicate={() => onDuplicateTask(item)} />) : <p className="my-4 text-xs text-muted">{unassigned ? 'No unassigned tasks.' : chunk ? 'No tasks in this chunk.' : 'No chunk selected.'}</p>}</div>

    </TaskListBody>
  </section>
}

