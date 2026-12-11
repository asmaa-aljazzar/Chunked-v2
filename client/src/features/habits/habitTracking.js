const matchingWords = [
  ['read', /read|book|pages|قراءة|كتاب/iu], ['write', /journal|writ|notes|كتابة/iu],
  ['fitness', /walk|run|workout|exercise|stretch|مشي|رياضة/iu],
  ['water', /water|hydrat|ماء/iu], ['sleep', /sleep|bedtime|نوم/iu],
  ['focus', /study|focus|learn|دراسة/iu], ['food', /cook|eat|meal|breakfast|طعام/iu],
  ['mindful', /breath|meditat|pray|صلاة|تأمل/iu], ['music', /music|piano|guitar|موسيقى/iu],
  ['sun', /sun|outside|morning|شمس/iu],
]

export const localHabitSymbol = (title) => matchingWords.find(([, pattern]) => pattern.test(title))?.[0] ?? 'sprout'

export function offsetMonth(month, offset) {
  const [year, number] = month.split('-').map(Number)
  return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7)
}

export function datesInMonth(month) {
  const end = new Date(`${offsetMonth(month, 1)}-01T00:00:00Z`)
  end.setUTCDate(0)
  return Array.from({ length: end.getUTCDate() }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)
}

export function offsetDate(date, days) {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

export function weekStart(date) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay()
  return offsetDate(date, -((day + 6) % 7))
}

export function datesInWeek(date) {
  return Array.from({ length: 7 }, (_, index) => offsetDate(date, index))
}

export function habitOccurs(habit, date) {
  return date >= habit.starts_on && habit.weekdays.map(Number).includes(new Date(`${date}T00:00:00Z`).getUTCDay())
}

export function canLogHabitDate(habit, date) {
  return habitOccurs(habit, date) || Boolean(habit.starts_on && date === offsetDate(habit.starts_on, -1))
}

export function habitProgress(habit, date, pending) {
  const entry = habit.completions?.find(({ completed_on }) => completed_on === date)
  const amount = pending?.date === date ? pending.amount : entry?.completed_count
  return { amount: amount ?? 0, target: entry?.target_count ?? habit.daily_target,
    unit: entry ? entry.unit : habit.unit }
}

export function habitColors(color) {
  if (!color) return { '--habit-color': 'var(--primary)', '--habit-ink': 'var(--primary)', '--habit-on-color': 'white' }
  const channels = color.match(/[0-9a-f]{2}/gi).map((part) => parseInt(part, 16) / 255)
  const luminance = channels.reduce((sum, value, index) => sum + [0.2126, 0.7152, 0.0722][index]
    * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4), 0)
  return {
    '--habit-color': color,
    '--habit-ink': luminance > 0.17 ? `color-mix(in srgb, ${color} 55%, #192a22)` : color,
    '--habit-on-color': luminance > 0.18 ? '#17241c' : '#fff',
  }
}
