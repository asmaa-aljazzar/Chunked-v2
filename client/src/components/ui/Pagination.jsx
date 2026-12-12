import Icon from './Icon'

export default function Pagination({ page, pageSize, totalItems, totalPages, onPageChange, label = 'Items', alwaysVisible = false, highlightNext = false, compact = false }) {
  if (totalPages <= 1 && !alwaysVisible) return null

  const first = totalItems === 0 ? 0 : (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, totalItems)
  const controlSize = compact ? 'size-8' : 'size-9 pointer-coarse:size-11'

  return (
    <nav aria-label={`${label} pagination`} className={`${compact ? 'mt-1 pt-1' : 'mt-3 pt-3'} flex flex-wrap items-center justify-between gap-2 border-t border-soft`}>
      <span className="text-[10px] tabular-nums text-muted">{first}–{last} of {totalItems}</span>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => onPageChange(page - 1)} disabled={page === 1} aria-label={`Previous page of ${label.toLowerCase()}`} className={`grid ${controlSize} place-items-center rounded-full border border-soft text-[var(--primary)] hover:bg-[var(--theme-tint)] disabled:cursor-default disabled:opacity-35`}>
          <Icon name="left" size={14} />
        </button>
        <span aria-live="polite" aria-atomic="true" className="min-w-12 text-center text-[10px] tabular-nums text-muted"><span className="sr-only">Page </span>{page} / {totalPages}</span>
        <button type="button" onClick={() => onPageChange(page + 1)} disabled={page === totalPages} aria-label={`Next page of ${label.toLowerCase()}`} className={`grid ${controlSize} place-items-center rounded-full border transition-colors disabled:cursor-default disabled:opacity-35 ${highlightNext && page < totalPages ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--theme-on-primary)] hover:bg-[var(--theme-ink)]' : 'border-soft text-[var(--primary)] hover:bg-[var(--theme-tint)]'}`}>
          <Icon name="right" size={14} />
        </button>
      </div>
    </nav>
  )
}
