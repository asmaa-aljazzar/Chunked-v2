import Icon from '../../../components/ui/Icon'
import { displayDate } from '../dayData'

export default function DayDateNavigation({ date, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => onChange(-1)} aria-label="Previous day" className="rounded-full border border-soft p-2 text-muted hover:bg-[var(--theme-surface)]">
        <Icon name="left" size={16} />
      </button>
      <span className="min-w-[96px] text-center text-xs font-medium">{displayDate(date)}</span>
      <button type="button" onClick={() => onChange(1)} aria-label="Next day" className="rounded-full border border-soft p-2 text-muted hover:bg-[var(--theme-surface)]">
        <Icon name="right" size={16} />
      </button>
    </div>
  )
}
