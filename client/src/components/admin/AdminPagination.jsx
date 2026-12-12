const buttonClass =
  'rounded-lg border border-[var(--admin-line)] px-3 py-2 disabled:opacity-40'

export default function AdminPagination({ label, page, lastPage, onPageChange, disabled = false, loading = false }) {
  return (
    <nav aria-label={label} className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
      <button
        type="button"
        disabled={disabled || page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={buttonClass + ' justify-self-start'}
      >
        Previous
      </button>

      <span aria-live="polite">
        {loading ? 'Loading…' : 'Page ' + page + ' of ' + lastPage}
      </span>

      <button
        type="button"
        disabled={disabled || page >= lastPage}
        onClick={() => onPageChange(page + 1)}
        className={buttonClass + ' justify-self-end'}
      >
        Next
      </button>
    </nav>
  )
}
