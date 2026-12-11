import { useState } from 'react'
import Icon from '../../../components/ui/Icon'
import Modal from '../../../components/ui/Modal'
import Select from '../../../components/ui/Select'
import TextField from '../../../components/ui/TextField'
import SproutMascot from '../../../components/user/SproutMascot'
import { TASK_TITLE_HINT, TASK_TITLE_MAX_LENGTH } from '../taskLimits'
import TaskAiSuggestion from './TaskAiSuggestion'
import GoalSelect from '../../goals/GoalSelect'

export default function TaskDialog({ chunks, date, task, initialChunkId, initialGoalId, onClose, onSave, isSaving = false, error }) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [chunkId, setChunkId] = useState(String(task ? (task.chunkId ?? '') : (initialChunkId ?? '')))
  const [priority, setPriority] = useState(task?.priority ?? 'medium')
  const [goalId, setGoalId] = useState(String(task ? (task.goalId ?? '') : (initialGoalId ?? '')))
  const [watching, setWatching] = useState(false)
  const titleTooLong = title.length > TASK_TITLE_MAX_LENGTH

  function submit(event) {
    event.preventDefault()
    if (isSaving) return
    const trimmedTitle = title.trim()
    if (!trimmedTitle || titleTooLong) return
    onSave({
      ...(task ?? {}),
      title: trimmedTitle,
      description: description.trim(),
      plannedDate: date,
      chunkId: chunkId ? Number(chunkId) : null,
      priority,
      goalId: goalId ? Number(goalId) : null,
    })
  }

  return (
    <Modal eyebrow="A small step" title={task ? 'Make an adjustment.' : 'What would you like to do?'} titleAside={<SproutMascot gaze={watching ? -1 : 0} />} onClose={onClose} className="max-w-lg">
      <form onSubmit={submit} className="mt-5 space-y-4" onFocus={(event) => {
        setWatching(event.target.name === 'title' || event.target.tagName === 'TEXTAREA')
      }} onBlur={() => setWatching(false)}>
        {error && <p role="alert" className="text-sm text-[#a34f43]">{error.message}</p>}
        <TextField
          label="Task"
          name="title"
          autoFocus
          required
          maxLength={TASK_TITLE_MAX_LENGTH}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Add a task to your day"
          hint={TASK_TITLE_HINT}
          error={titleTooLong ? `Use ${TASK_TITLE_MAX_LENGTH} characters or fewer. Move the extra details to the description.` : error?.errors?.title?.[0]}
        />
        <label className="block text-xs font-semibold text-[#46564b]">Description <span className="font-normal text-muted">(optional)</span>
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} placeholder="Anything that will help you start?" className="mt-2 w-full resize-y rounded-xl border border-soft bg-white px-3 py-2.5 text-sm font-normal text-[#253a30] outline-none focus:border-[#7b9480]" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-[#46564b]">Part of your day
            <Select name="chunk_id" value={chunkId} onChange={(event) => setChunkId(event.target.value)} className="mt-2" aria-invalid={Boolean(error?.errors?.chunk_id)}>
              <option value="">Unassigned</option>{chunks.map((chunk) => <option key={chunk.id} value={chunk.id}>{chunk.name}</option>)}
            </Select>
          </label>
          <label className="block text-xs font-semibold text-[#46564b]">Priority
            <Select name="priority" value={priority} onChange={(event) => setPriority(event.target.value)} className="mt-2" aria-invalid={Boolean(error?.errors?.priority)}>
              <option value="low">Low</option><option value="medium">Usual</option><option value="high">Important</option>
            </Select>
          </label>
        </div>
        <GoalSelect value={goalId} onChange={(event) => setGoalId(event.target.value)} error={error?.errors?.goal_id?.[0]} />
        <TaskAiSuggestion
          task={{ id: task?.id, title, description, plannedDate: date, chunkId, priority, goalId }}
          chunks={chunks}
          isSaving={isSaving}
          draft
          onApply={(suggestion) => {
            if (Object.hasOwn(suggestion, 'chunk_id')) setChunkId(suggestion.chunk_id == null ? '' : String(suggestion.chunk_id))
            if (Object.hasOwn(suggestion, 'priority')) setPriority(suggestion.priority)
          }}
        />
        <div className="sticky -bottom-3 -mx-3 flex items-center justify-between gap-3 border-t border-soft bg-[#fffefb] px-3 py-3 sm:-bottom-5 sm:-mx-5 sm:px-5">
          <button type="button" onClick={onClose} className="rounded-xl px-3 py-2 text-sm text-muted hover:bg-[#eeeee5]">Not now</button>
          <button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 rounded-xl bg-[#3f6e5d] px-5 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-60"><Icon name="plus" size={16} />{isSaving ? 'Saving…' : task ? 'Save changes' : 'Add to my day'}</button>
        </div>
      </form>
    </Modal>
  )
}
