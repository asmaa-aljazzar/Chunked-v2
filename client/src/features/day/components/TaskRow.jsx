import Icon from '../../../components/ui/Icon'
import DropdownMenu from '../../../components/ui/DropdownMenu'

export default function TaskRow({ task, compact = false, fixedHeight = false, onToggle, onEdit, onReview, onRemove, onDuplicate }) {
  return (
    <div className={`group relative flex min-w-0 items-start gap-3 rounded-xl ps-[41px] pe-2.5 ${fixedHeight ? 'h-[var(--task-row-height)] py-1.5' : 'py-3'} ${compact ? 'hover:bg-[#eeeee5]/70' : 'hover:bg-[#eeeee5]/50'}`}>
      <button type="button" onClick={task.completionPending ? undefined : onToggle} aria-label={task.completedAt ? `Mark ${task.title} incomplete` : `Complete ${task.title}`} aria-pressed={Boolean(task.completedAt)} aria-disabled={task.completionPending || undefined} aria-busy={task.completionPending || undefined} className="group/checkbox absolute inset-0 rounded-xl">
        <span aria-hidden="true" className={`absolute start-2.5 grid size-[19px] place-items-center rounded-full border transition-transform group-active/checkbox:scale-95 ${fixedHeight ? 'top-2' : 'top-3.5'} ${task.completedAt ? 'border-[#3f6e5d] bg-[#3f6e5d] text-white' : 'border-[#b7c0b4] text-transparent group-hover/checkbox:border-[#3f6e5d]'}`}>
          {task.completedAt && <Icon name="check" size={12} strokeWidth={2.5} />}
        </span>
      </button>

      <div className="pointer-events-none relative z-10 min-w-0 flex-1">
        <button type="button" onClick={onEdit} aria-label={`Edit ${task.title}`} disabled={task.completionPending} className="pointer-events-auto block w-fit max-w-full rounded-sm text-left hover:underline">
          <span className={`line-clamp-2 [overflow-wrap:anywhere] text-[13px] ${fixedHeight ? 'leading-4' : 'leading-5'} ${task.completedAt ? 'text-muted line-through decoration-[#9aa398]' : 'text-[#253a30]'}`}>{task.title}{task.pinned && <span className="ml-2 text-[10px] text-muted">Pinned</span>}</span>
        </button>
        {task.description && !compact && <span className="mt-1 line-clamp-2 [overflow-wrap:anywhere] text-[11px] text-muted">{task.description}</span>}
        {task.goalTitle && <span className={`mt-1 text-[10px] font-medium text-[#52755b] ${fixedHeight ? 'line-clamp-1 leading-3' : 'block'}`}>Goal: {task.goalTitle}</span>}
      </div>

      {task.priority === 'high' && <span className="pointer-events-none relative mt-1 shrink-0 rounded-full bg-[#f2e4d9] px-2 py-1 text-[9px] font-medium text-[#96654e]">Important</span>}

      <div className="relative z-10 shrink-0"><DropdownMenu portal={fixedHeight} label={`Options for ${task.title}`} items={[
        { label: 'Edit task', onSelect: onEdit, disabled: task.completionPending },
        { label: 'Duplicate task', icon: 'plus', onSelect: onDuplicate },
        { label: 'View details', onSelect: onReview, disabled: task.completionPending },
        { label: task.completedAt ? 'Mark as unfinished' : 'Mark as done', onSelect: onToggle, disabled: task.completionPending },
        { label: 'Let it go', icon: 'trash', danger: true, onSelect: onRemove, disabled: task.completionPending },
      ]} /></div>
    </div>
  )
}
