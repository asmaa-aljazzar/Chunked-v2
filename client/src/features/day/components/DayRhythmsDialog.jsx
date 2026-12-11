import { useState } from 'react'
import Modal from '../../../components/ui/Modal'

const action = 'min-h-9 rounded-lg border border-soft px-3 text-xs font-medium text-[#345a47] hover:bg-[#edf2e9] disabled:opacity-50'
const deleteAction = 'min-h-9 rounded-lg border border-soft px-3 text-xs font-medium text-[#a34f43] hover:bg-[#f6e9e4] disabled:opacity-50'

function RhythmCard({ rhythm, active, children }) {
  return <article className="min-w-0 rounded-xl border border-soft p-3">
    <div className="flex items-start justify-between gap-2">
      <h3 className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">{rhythm.name}</h3>
      {active && <span className="shrink-0 text-[10px] font-medium text-[#345a47]">Active</span>}
    </div>
    <p className="mt-1 text-[11px] text-muted">{rhythm.chunks.length} {rhythm.chunks.length === 1 ? 'chunk' : 'chunks'}</p>
    <ul aria-label="Chunks" className="mt-2 flex flex-wrap gap-1.5">
      {rhythm.chunks.map((chunk, index) => <li key={chunk.id ?? index} className="max-w-full truncate rounded-full border border-soft px-2 py-0.5 text-[10px] text-muted" title={chunk.name}>{chunk.name}</li>)}
    </ul>
    <div className="mt-3 flex flex-wrap gap-2">{children}</div>
  </article>
}

export default function DayRhythmsDialog({ rhythms, templates, activeId, onChoose, onEdit, onSuggest, onDelete, onClearError, onClose, saving, error }) {
  const [deleting, setDeleting] = useState(null)

  function cancelDelete() {
    if (saving) return
    setDeleting(null)
    onClearError()
  }

  if (deleting) return <Modal title="Delete rhythm?" titleClassName="m-0 text-xl font-semibold" className="max-w-md" onClose={cancelDelete}>
    <p className="mt-3 text-sm text-muted">
      Delete <strong>{deleting.name}</strong> and its chunks? Tasks in those chunks will move to Unassigned.
      {deleting.id === activeId && ' You can choose another active rhythm afterward.'}
    </p>
    {error && <p role="alert" className="mt-3 text-xs text-[#a34f43]">{error.message}</p>}
    <div className="mt-4 flex flex-wrap justify-end gap-2">
      <button type="button" className={action} disabled={saving} onClick={cancelDelete}>Cancel</button>
      <button type="button" className="min-h-9 rounded-lg bg-[#a34f43] px-3 text-xs font-semibold text-white hover:bg-[#874137] disabled:opacity-50" disabled={saving}
        onClick={async () => { if (await onDelete(deleting.id)) setDeleting(null) }}>{saving ? 'Deleting…' : 'Delete rhythm'}</button>
    </div>
  </Modal>

  return <Modal title="Day rhythms" titleClassName="m-0 text-xl font-semibold" className="max-w-2xl" onClose={() => { if (!saving) onClose() }}>
    {error && <p role="alert" className="mt-3 text-xs text-[#a34f43]">{error.message}</p>}
    <button type="button" disabled={saving} onClick={onSuggest} className={`mt-3 ${action}`}>Suggest rhythm</button>
    {!!rhythms.length && <section className="mt-4" aria-labelledby="saved-rhythms-heading">
      <h3 id="saved-rhythms-heading" className="text-sm font-semibold">Saved rhythms</h3>
      <div className="mt-2 grid items-start gap-2 sm:grid-cols-2">
        {rhythms.map((rhythm) => <RhythmCard key={rhythm.id} rhythm={rhythm} active={rhythm.id === activeId}>
          <button type="button" className={action} disabled={saving} aria-label={`Edit ${rhythm.name}`} onClick={() => onEdit(rhythm.id)}>Edit chunks</button>
          {rhythm.id !== activeId && <button type="button" className={action} disabled={saving} aria-label={`Use ${rhythm.name}`} onClick={() => onChoose({ id: rhythm.id })}>Use rhythm</button>}
          <button type="button" className={deleteAction} disabled={saving} aria-label={`Delete ${rhythm.name} rhythm`}
            onClick={() => { onClearError(); setDeleting(rhythm) }}>Delete rhythm</button>
        </RhythmCard>)}
      </div>
    </section>}
    <section className="mt-4" aria-labelledby="default-rhythms-heading">
      <h3 id="default-rhythms-heading" className="text-sm font-semibold">Default rhythms</h3>
      <div className="mt-2 grid items-start gap-2 sm:grid-cols-2">
        {templates.map((template) => <RhythmCard key={template.key} rhythm={template}>
          <button type="button" className={action} disabled={saving} aria-label={`Use ${template.name} template`} onClick={() => onChoose({ templateKey: template.key })}>Use template</button>
        </RhythmCard>)}
      </div>
    </section>
    <button type="button" className={`mt-4 ${action}`} disabled={saving} onClick={onClose}>Done</button>
  </Modal>
}
