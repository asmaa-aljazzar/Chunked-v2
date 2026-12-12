export default function ThemeModeToggle({ mode, onChange, disabled = false }) {
  return (
    <div className="inline-flex shrink-0 rounded-lg border border-soft p-0.5" role="group" aria-label="Theme appearance">
      {['light', 'dark'].map((option) => (
        <button key={option} type="button" aria-pressed={mode === option} disabled={disabled}
          onClick={() => onChange(option)}
          className="rounded-md px-2 py-1 text-[10px] capitalize hover:bg-current/5 aria-pressed:bg-[color-mix(in_srgb,var(--primary)_15%,var(--theme-surface))] aria-pressed:font-semibold disabled:opacity-50">
          {option}
        </button>
      ))}
    </div>
  )
}
