import { useState } from 'react'
import ThemePickerDialog from '../../components/user/ThemePickerDialog'
import ThemePalettePreview from '../../components/user/ThemePalettePreview'
import { useOutletContext } from 'react-router'
import SoundToggle from '../../components/user/SoundToggle'
import SoundControls from '../../components/user/SoundControls'
import CollapsedSidebarStreak from '../../components/user/CollapsedSidebarStreak'
import SproutMascot from '../../components/user/SproutMascot'

export default function Settings() {
  const {
    muted, toggleSound, soundPreferences, setSoundPreference, navPosition, setNavPosition,
    themes, themeId, themeMode, themeLoading, themeSaving, themeError, selectTheme, refreshThemes,
  } = useOutletContext()
  const [showThemes, setShowThemes] = useState(false)
  const selectedTheme = themes.find((theme) => theme.id === themeId)
  return <div className="mx-auto max-w-[1070px] px-5 py-8 sm:px-8">
    <div className="flex flex-wrap items-center gap-2">
      <h1 className="m-0 text-xl font-semibold">Settings</h1>
      <CollapsedSidebarStreak />
      <SproutMascot />
    </div>
    <div className="surface mt-4 max-w-2xl divide-y divide-[var(--theme-track)] rounded-xl border border-soft px-4">
      <section className="py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="m-0 text-sm font-semibold">Appearance</h2>
          <div aria-label={`Current theme: ${selectedTheme?.name ?? 'Chunked default'}`} className="w-full max-w-[15rem] rounded-lg border border-soft bg-[var(--theme-surface)] px-3 py-2 sm:w-auto">
            <ThemePalettePreview theme={selectedTheme} mode={themeMode} />
          </div>
        </div>
        <p className="mb-0 mt-1 text-xs text-muted">Choose a theme. Switch between light and dark modes from the profile menu.</p>
        {themeError && !showThemes && <p role="alert" className="mb-0 mt-2 text-xs text-[var(--theme-danger)]">{themeError}</p>}
        <div className="mt-3">
          <button type="button" disabled={themeLoading || themeSaving} onClick={() => { refreshThemes(); setShowThemes(true) }}
            className="rounded-lg bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-[var(--theme-on-primary)] disabled:opacity-50">Change theme</button>
        </div>
        {showThemes && <ThemePickerDialog themes={themes} themeId={themeId} mode={themeMode} saving={themeSaving || themeLoading}
          error={themeError} onClose={() => { if (!themeSaving) setShowThemes(false) }}
          onSelect={async (id) => { if (id === themeId || await selectTheme(id)) setShowThemes(false) }} />}
      </section>
      <section className="py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">Sounds</h2>
          <SoundToggle muted={muted} onToggle={toggleSound} />
        </div>
        <SoundControls preferences={soundPreferences} onChange={setSoundPreference} />
      </section>
      <section className="flex flex-wrap items-center justify-between gap-3 py-3">
        <h2 className="text-sm font-semibold">Navigation</h2>
        <div className="flex flex-wrap gap-1 rounded-lg border border-soft p-1">
          {Object.entries({ sidebar: 'Left', top: 'Top', right: 'Right', bottom: 'Bottom' }).map(([position, label]) =>
            <button key={position} type="button" aria-pressed={navPosition === position} onClick={() => setNavPosition(position)}
              className={`rounded-md px-2 py-1.5 text-xs ${navPosition === position ? 'bg-[var(--theme-tint)] font-semibold text-[var(--theme-ink)]' : 'hover:bg-current/5'}`}>{label}</button>
          )}
        </div>
      </section>
    </div>
  </div>
}
