import { useState } from 'react'
import Modal from '../../../components/ui/Modal'
import TextField from '../../../components/ui/TextField'
import { chunkTimeErrors } from '../chunkTimes'

export default function ChunkFormDialog({ chunk, chunks, onClose, onCommit }) {
  const [name, setName] = useState(chunk.name)
  const [startTime, setStartTime] = useState(chunk.startTime)
  const [endTime, setEndTime] = useState(chunk.endTime)
  const isNew = !chunks.some((item) => item.key === chunk.key)
  const candidate = { ...chunk, name: name.trim(), startTime, endTime }
  const proposed = isNew ? [...chunks, candidate] : chunks.map((item) => item.key === chunk.key ? candidate : item)
  const index = proposed.findIndex((item) => item.key === chunk.key)
  const timeError = chunkTimeErrors(proposed)[index]

  function submit(event) {
    event.preventDefault()
    if (!candidate.name || timeError) return
    onCommit(candidate)
  }

  return <Modal title={isNew ? 'Add chunk' : 'Edit chunk'} titleClassName="m-0 text-xl font-semibold" onClose={onClose} className="max-w-md">
    <form onSubmit={submit} className="mt-5 space-y-4">
      <TextField label="Name" value={name} maxLength={255} required autoFocus onChange={(event) => setName(event.target.value)} />
      <details>
        <summary className="w-fit cursor-pointer rounded text-xs font-medium text-[#3f6e5d]">Time (optional)</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <TextField label="Start" type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
          <TextField label="End" type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
        </div>
        {startTime && endTime && endTime < startTime && <p className="mt-1 text-[11px] text-muted">Ends the next day.</p>}
      </details>
      {timeError && <p role="alert" className="text-xs text-[#a34f43]">{timeError}</p>}
      <div className="flex items-center justify-between gap-3 border-t border-soft pt-3">
        <button type="button" onClick={onClose} className="min-h-10 rounded-lg px-3 text-xs text-muted hover:bg-[#edf2e9]">Cancel</button>
        <button type="submit" disabled={!name.trim() || Boolean(timeError)} className="min-h-10 rounded-lg bg-[#3f6e5d] px-4 text-xs font-semibold text-white hover:bg-[#345a47] disabled:opacity-50">{isNew ? 'Add to list' : 'Update list'}</button>
      </div>
    </form>
  </Modal>
}
