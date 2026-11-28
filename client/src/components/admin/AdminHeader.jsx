import AdminIcon from './AdminIcon'

export default function AdminHeader({ activePage, dark, onToggleTheme }) {
  const themeLabel = dark ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <header className="flex min-h-18 items-center justify-between gap-2 border-b border-[var(--admin-line)] bg-[var(--admin-surface)] px-3 sm:px-8">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 text-xs sm:text-sm">
        <span className="hidden text-[var(--admin-muted)] sm:inline">Workspace</span>
        <span aria-hidden="true" className="hidden text-[var(--admin-muted)] sm:inline">/</span>
        <span className="font-semibold">{activePage}</span>
      </div>
      <button type="button" onClick={onToggleTheme} aria-label={themeLabel} title={themeLabel}
        className="grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--admin-line)] text-[var(--admin-muted)] hover:bg-[var(--admin-canvas)] hover:text-[var(--admin-text)]">
        <AdminIcon name={dark ? 'sun' : 'moon'} />
      </button>
    </header>
  )
}
