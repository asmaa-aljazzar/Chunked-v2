import AdminDialog from '../AdminDialog'

const colorKeys = ['primary', 'background', 'surface', 'text', 'accent']

const colorPickerClass =
  'size-11 cursor-pointer appearance-none rounded-full border border-[var(--admin-line)] bg-transparent p-1 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0 [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-0'

const primaryButtonClass =
  'rounded-lg bg-[var(--admin-gold)] px-4 py-2 text-sm font-semibold text-[#243b30] disabled:opacity-50'

const secondaryButtonClass =
  'rounded-lg border border-[var(--admin-line)] px-4 py-2 text-sm disabled:opacity-50'

export default function ThemeEditorDialog({
  dialogRef, themeName, setThemeName, mode, setMode, description, setDescription, colors, setColors,
  isCreating, isSuggesting, paletteError, createError, handleSuggestPalette, handleCreateTheme,
  handleShowPreview, fieldClass, isEditing
}) {
  const isEditorBusy = isSuggesting || isCreating

  return (
    <AdminDialog
      dialogRef={dialogRef}
      labelledBy="theme-editor-heading"
      size="max-w-2xl"
      busy={isCreating}
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id="theme-editor-heading" className="m-0! font-serif! text-xl! text-inherit!">
          {isEditing ? 'Edit theme' : 'Add theme'}
        </h2>

        <button
          type="button"
          disabled={isCreating}
          onClick={() => dialogRef.current.close()}
          className={secondaryButtonClass}
        >
          Close
        </button>
      </div>

      <form onSubmit={handleCreateTheme} className="grid gap-5 text-sm">
        <label>
          Theme name
          <input
            value={themeName}
            onChange={(event) => setThemeName(event.target.value)}
            required
            maxLength={255}
            disabled={isCreating}
            className={fieldClass}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
          <fieldset disabled={isEditorBusy}>
            <legend className="mb-2 font-medium">Mode</legend>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
              {['light', 'dark'].map((option) => (
                <label key={option} className="cursor-pointer">
                  <input
                    type="radio"
                    name="theme-mode"
                    value={option}
                    checked={mode === option}
                    onChange={() => setMode(option)}
                    className="peer sr-only"
                  />
                  <span className="flex items-center gap-2 rounded-xl border border-[var(--admin-line)] bg-[var(--admin-canvas)] px-3 py-3 capitalize peer-checked:border-[var(--admin-gold)] peer-checked:font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--admin-gold)]">
                    <span
                      aria-hidden="true"
                      className={`size-4 rounded-full border border-[var(--admin-line)] ${
                        option === 'light' ? 'bg-[#fffdf8]' : 'bg-[#243b30]'
                      }`}
                    />
                    {option}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid min-w-0 gap-3">
            <label>
              Describe your palette
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="A cozy birthday with warm pink and gold"
                maxLength={500}
                rows={3}
                disabled={isEditorBusy}
                className={fieldClass}
              />
            </label>

            <button
              type="button"
              onClick={handleSuggestPalette}
              disabled={isEditorBusy || !description.trim()}
              aria-busy={isSuggesting}
              className={`w-fit ${secondaryButtonClass}`}
            >
              {isSuggesting ? 'Suggesting…' : 'Suggest palette'}
            </button>

            {paletteError && <p role="alert">{paletteError}</p>}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 border-t border-[var(--admin-line)] pt-4">
          {colorKeys.map((key) => (
            <label key={key} className="grid justify-items-center gap-1 text-xs capitalize">
              {key}
              <input
                type="color"
                value={colors[key]}
                disabled={isEditorBusy}
                onChange={(event) => {
                  const color = event.target.value
                  setColors((current) => ({ ...current, [key]: color }))
                }}
                className={colorPickerClass}
              />
            </label>
          ))}
        </div>

        {createError && <p role="alert">{createError}</p>}

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={isEditorBusy}
            onClick={handleShowPreview}
            className={secondaryButtonClass}
          >
            Show preview
          </button>

          <button type="submit" disabled={isEditorBusy} className={primaryButtonClass}>
            {isCreating ? 'Saving…' : isEditing ? 'Save changes' : 'Create theme'}
          </button>
        </div>
      </form>
    </AdminDialog>
  )
}
