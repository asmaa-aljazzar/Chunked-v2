import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import api from '../../api'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import AdminPagination from '../../components/admin/AdminPagination'
import ThemeCard from '../../components/admin/themes/ThemeCard'
import ThemeEditorDialog from '../../components/admin/themes/ThemeEditorDialog'
import ThemePreviewDialog from '../../components/admin/themes/ThemePreviewDialog'

const defaultColors = {
  primary: '#294638',
  background: '#F6F2E9',
  surface: '#FFFDF8',
  text: '#243B30',
  accent: '#C5AB73',
}

const fieldClass =
  'mt-1 block w-full rounded-lg border border-[var(--admin-line)] bg-[var(--admin-canvas)] px-3 py-2'

const primaryButtonClass =
  'rounded-lg bg-[var(--admin-gold)] px-4 py-2 text-sm font-semibold text-[#243b30] disabled:opacity-50'

const secondaryButtonClass =
  'rounded-lg border border-[var(--admin-line)] px-4 py-2 text-sm disabled:opacity-50'

export default function Themes() {
  const editorRef = useRef(null)
  const previewRef = useRef(null)

  const [themesPage, setThemesPage] = useState(null)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ search: '', mode: '', status: ''})
  const [galleryVersion, setGalleryVersion] = useState(0)
  const [isLoadingThemes, setIsLoadingThemes] = useState(true)
  const [galleryError, setGalleryError] = useState('')
  const [savedPreview, setSavedPreview] = useState(null)
  const [editingTheme, setEditingTheme] = useState(null)
  const [themeName, setThemeName] = useState('')
  const [mode, setMode] = useState('light')
  const [description, setDescription] = useState('')
  const [colors, setColors] = useState(defaultColors)
  const [isSuggesting, setIsSuggesting] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [paletteError, setPaletteError] = useState('')
  const [createError, setCreateError] = useState('')
  const [isUpdatingAvailability, setIsUpdatingAvailability] = useState(false)
  const [availabilityError, setAvailabilityError] = useState('')

  const themes = themesPage?.data ?? []
  const isEditorBusy = isSuggesting || isCreating

  useEffect(() => {
    const controller = new AbortController()

    setIsLoadingThemes(true)
    setGalleryError('')

    api.get('/api/admin/themes', {
      params: {
        page,
        search: filters.search || undefined,
        status: filters.status || undefined,
        mode: filters.mode || undefined,
      },
      signal: controller.signal,
    })
      .then(({ data }) => setThemesPage(data))
      .catch(() => {
        if (!controller.signal.aborted) setGalleryError('Could not load themes.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingThemes(false)
      })

    return () => controller.abort()
  }, [page, filters, galleryVersion])

  function handleFilterThemes(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)

    setPage(1)
    setFilters({
      search: String(form.get('search') ?? '').trim(),
      mode: String(form.get('mode') ?? ''),
      status: String(form.get('status') ?? ''),
    })
  }

  async function handleSuggestPalette() {
    const prompt = description.trim()

    if (!prompt || isEditorBusy) return

    setPaletteError('')
    setIsSuggesting(true)

    try {
      await api.get('/sanctum/csrf-cookie')

      const { data } = await api.post('/api/admin/themes/suggest-palette', {
        description: prompt,
        mode,
      })

      setColors(data.colors)
    } catch (error) {
      setPaletteError(error.response?.data?.message ?? 'Could not suggest a palette.')
    } finally {
      setIsSuggesting(false)
    }
  }

  async function handleCreateTheme(event) {
    event.preventDefault()

    if (isEditorBusy) return

    const name = themeName.trim()

    if (!name) {
      setCreateError('Enter a theme name.')
      return
    }

    setCreateError('')
    setIsCreating(true)

    try {
      await api.get('/sanctum/csrf-cookie')
      const payload = { name, mode, colors }

      if (editingTheme) {
        await api.patch(`/api/admin/themes/${editingTheme.id}`, payload)
      } else {
        await api.post('/api/admin/themes', payload)
      }
      if (editorRef.current.open) editorRef.current.close()
      if (previewRef.current.open) previewRef.current.close()

      setThemeName('')
      setDescription('')
      setMode('light')
      setColors(defaultColors)
      setPaletteError('')
      setGalleryVersion((version) => version + 1)
      if (!editingTheme) setPage(1)
      toast.success(`“${name}” was ${editingTheme ? 'updated' : 'created'}.`)
      setEditingTheme(null)
    } catch (error) {
      setCreateError(error.response?.data?.message ?? 'Could not create the theme.')
    } finally {
      setIsCreating(false)
    }
  }

  function handleShowPreview() {
    setSavedPreview(null)
    setCreateError('')
    editorRef.current.close()
    previewRef.current.showModal()
  }

  function handleEditPalette() {
    previewRef.current.close()
    editorRef.current.showModal()
  }

  function handleEditSavedTheme() {
    setEditingTheme(savedPreview)
    setThemeName(savedPreview.name)
    setMode(savedPreview.mode)
    setColors({ ...defaultColors, ...savedPreview.colors })
    setDescription('')
    setPaletteError('')
    setCreateError('')
    handleEditPalette()
  }

  async function handleToggleThemeAvailability() {
    if (!savedPreview || isUpdatingAvailability) return

    setAvailabilityError('')
    setIsUpdatingAvailability(true)

    try {
      await api.get('/sanctum/csrf-cookie')

      const { data: updatedTheme } = await api.patch(
        `/api/admin/themes/${savedPreview.id}`,
        { is_active: !savedPreview.is_active },
      )

      setSavedPreview(updatedTheme)
      setThemesPage((currentPage) =>
        currentPage
          ? {
            ...currentPage,
            data: currentPage.data.map((theme) =>
              theme.id === updatedTheme.id ? updatedTheme : theme,
            ),
          }
          : currentPage,
      )
      if (filters.status) {
        setPage(1)
        setGalleryVersion((version) => version + 1)
      }
    } catch (error) {
      setAvailabilityError(
        error.response?.data?.message ?? 'Could not update the theme status.',
      )
    } finally {
      setIsUpdatingAvailability(false)
    }
  }

  return (
    <>
      <AdminPageHeader title="Themes">
        <button
          type="button"
          onClick={() => {
            if (editingTheme) {
              setEditingTheme(null)
              setThemeName('')
              setMode('light')
              setDescription('')
              setColors(defaultColors)
              setPaletteError('')
              setCreateError('')
            }

            editorRef.current.showModal()
          }}
          className={primaryButtonClass}
        >
          Add theme
        </button>
      </AdminPageHeader>

      <section
        aria-labelledby="saved-themes-heading"
        className="admin-fill-panel rounded-2xl border border-[var(--admin-line)] bg-[var(--admin-surface)] p-4 sm:p-5"
      >
        <h2 id="saved-themes-heading" className="m-0! mb-4! font-serif! text-xl! text-inherit!">
          Saved themes
        </h2>

        <form
          onSubmit={handleFilterThemes}
          className="mb-5 grid max-w-3xl items-end gap-3 text-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_8rem_9rem_auto]"
        >
          <label>
            Search by name
            <input
              name="search"
              placeholder="Cozy night"
              maxLength={100}
              className={fieldClass}
            />
          </label>

          <label>
            Filter by mode
            <select name="mode" className={fieldClass}>
              <option value="">All</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>

          <label>
            Availability
            <select name="status" className={fieldClass}>
              <option value="">All statuses</option>
              <option value="enabled">Enabled</option>
              <option value="disabled">Disabled</option>
            </select>
          </label>

          <button type="submit" className={secondaryButtonClass}>
            Apply filters
          </button>
        </form>

        {galleryError && <p role="alert">{galleryError}</p>}
        {!isLoadingThemes && !galleryError && themes.length === 0 && (
          <p>{filters.search || filters.mode || filters.status ? 'No matching themes.' : 'No themes yet.'}</p>
        )}

        <div className="admin-record-scroll" role="region" aria-labelledby="saved-themes-heading" tabIndex={0}>
          <ul
            aria-busy={isLoadingThemes}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {isLoadingThemes && !themesPage
              ? [1, 2, 3, 4].map((slot) => (
                <li
                  key={`placeholder-${slot}`}
                  aria-hidden="true"
                  className="flex min-h-[4.5rem] items-center gap-3 rounded-xl border border-[var(--admin-line)] bg-[var(--admin-canvas)] px-4 py-3"
                >
                  <div className="flex shrink-0 gap-1">
                    {[1, 2, 3, 4, 5].map((dot) => (
                      <span key={dot} className="size-3.5 rounded-full bg-current/10" />
                    ))}
                  </div>

                  <div className="grid gap-2">
                    <span className="h-3 w-24 rounded-full bg-current/10" />
                    <span className="h-2 w-14 rounded-full bg-current/5" />
                  </div>
                </li>
              ))
              : themes.map((theme) => (
                <ThemeCard
                  key={theme.id}
                  theme={theme}
                  onPreview={() => {
                    if (isEditorBusy) return
                    setAvailabilityError('')
                    setSavedPreview(theme)
                    previewRef.current.showModal()
                  }}
                />
              ))}
          </ul>
        </div>

        {themesPage?.last_page > 1 && (
          <AdminPagination
            label="Themes pagination"
            page={themesPage.current_page}
            lastPage={themesPage.last_page}
            onPageChange={setPage}
            disabled={isLoadingThemes}
          />
        )}
      </section >

      <ThemeEditorDialog
        dialogRef={editorRef}
        themeName={themeName}
        setThemeName={setThemeName}
        mode={mode}
        setMode={setMode}
        description={description}
        setDescription={setDescription}
        colors={colors}
        setColors={setColors}
        isCreating={isCreating}
        isSuggesting={isSuggesting}
        paletteError={paletteError}
        createError={createError}
        handleSuggestPalette={handleSuggestPalette}
        handleCreateTheme={handleCreateTheme}
        handleShowPreview={handleShowPreview}
        fieldClass={fieldClass}
        isEditing={Boolean(editingTheme)}
      />

      <ThemePreviewDialog
        dialogRef={previewRef}
        colors={savedPreview ? { ...defaultColors, ...savedPreview.colors } : colors}
        savedTheme={savedPreview}
        onEditTheme={handleEditSavedTheme}
        isEditing={Boolean(editingTheme)} themeName={themeName}
        setThemeName={setThemeName}
        isCreating={isCreating}
        createError={createError}
        handleCreateTheme={handleCreateTheme}
        handleEditPalette={handleEditPalette}
        fieldClass={fieldClass}
        onToggleAvailability={handleToggleThemeAvailability}
        isUpdatingAvailability={isUpdatingAvailability}
        availabilityError={availabilityError}
      />
    </>
  )
}