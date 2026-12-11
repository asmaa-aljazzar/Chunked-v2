import Icon from '../../../components/ui/Icon'

export default function TaskPanelActions({ onAdd, onSuggest, disabled }) {
  return <div className="flex flex-wrap items-center gap-2">
    <button type="button" onClick={onSuggest} disabled={disabled} className="min-h-9 rounded-lg border border-soft px-3 py-2 text-[11px] font-medium text-[#3f6e5d] hover:bg-[#edf2e9] disabled:opacity-50">Suggest task</button>
    <button type="button" onClick={onAdd} disabled={disabled} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#3f6e5d] px-3 py-2 text-[11px] font-semibold text-white hover:bg-[#345a47] disabled:opacity-50"><Icon name="plus" size={13} />Add task</button>
  </div>
}
