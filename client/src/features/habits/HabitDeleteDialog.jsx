import Modal from '../../components/ui/Modal'

export default function HabitDeleteDialog({ habit, busy, error, onCancel, onDelete }) {
  return <Modal title="Delete habit?" titleClassName="m-0 text-xl font-semibold" className="max-w-md" onClose={() => { if (!busy) onCancel() }}>
    <p className="mt-3 text-sm text-muted">
      Permanently delete <strong>{habit.title}</strong>? Its check-ins and streak history will also be removed.
    </p>
    {error && <p role="alert" className="mt-3 text-xs text-[var(--theme-danger)]">{error}</p>}
    <div className="mt-4 flex justify-end gap-2">
      <button type="button" disabled={busy} onClick={onCancel} className="min-h-10 rounded-lg border border-soft px-3 text-xs disabled:opacity-50">Cancel</button>
      <button type="button" disabled={busy} onClick={onDelete} className="min-h-10 rounded-lg bg-[var(--theme-danger)] px-3 text-xs font-semibold text-[var(--theme-surface)] disabled:opacity-50">
        {busy ? 'Deleting…' : 'Delete habit'}
      </button>
    </div>
  </Modal>
}
