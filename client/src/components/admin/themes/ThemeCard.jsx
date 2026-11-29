const colorKeys = ['primary', 'background', 'surface', 'text', 'accent']

export default function ThemeCard({ theme, onPreview }) {
  const colors = theme.colors ?? {}

  return (
    <li className="theme-card-enter min-w-0">
      <button
        type="button"
        onClick={onPreview}
        aria-label={`Preview ${theme.name}`}
        className="min-h-[4.5rem] flex h-full w-full cursor-pointer flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-[var(--admin-line)] px-4 py-3 text-left hover:ring-1 hover:ring-[var(--admin-gold)]"
        style={{
          backgroundColor: colors.surface ?? 'var(--admin-surface)',
          color: colors.text ?? 'var(--admin-text)',
        }}
      >
        <span className="flex shrink-0 gap-1" aria-hidden="true">
          {colorKeys.map((key) => (
            <span
              key={key}
              title={`${key}: ${colors[key] ?? 'No color set'}`}
              style={{ backgroundColor: colors[key] }}
              className="size-3.5 rounded-full border border-current/20"
            />
          ))}
        </span>

        <span className="min-w-0">
          <span className="block break-words text-sm font-semibold">{theme.name}</span>
          <span className="block text-xs capitalize opacity-75">{theme.mode} mode</span>
        </span>
        <span className="mt-1 inline-flex rounded-full border border-current/20 px-2 py-0.5 text-xs">
          {theme.is_active ? 'Enabled' : 'Disabled'}
        </span>
      </button>
    </li>
  )
}