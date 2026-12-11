export const defaultFilters = { query: '', taskFilter: 'all', sort: 'newest', from: '', to: '' }

export function filterGoals(goals, { query = '', taskFilter = 'all', sort = 'newest', from = '', to = '', dateField = 'created_at' } = {}) {
  const search = query.trim().toLowerCase()
  const filtered = goals.filter((goal) => {
    if (search && !`${goal.title} ${goal.description ?? ''}`.toLowerCase().includes(search)) return false
    if (taskFilter === 'linked' && goal.tasks.length === 0) return false
    if (taskFilter === 'unlinked' && goal.tasks.length !== 0) return false
    if (taskFilter === 'unfinished' && !goal.tasks.some((task) => !task.completedAt)) return false
    const date = (goal[dateField] ?? '').slice(0, 10)
    return (!from || date >= from) && (!to || date <= to)
  })
  return filtered.sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title) : sort === 'oldest'
    ? String(a[dateField] ?? '').localeCompare(String(b[dateField] ?? '')) || a.id - b.id
    : String(b[dateField] ?? '').localeCompare(String(a[dateField] ?? '')) || b.id - a.id)
}
