import { useState } from 'react'

export default function RegistrationChart({ registrations }) {
  const [activeBar, setActiveBar] = useState(null)
  const maxCount = Math.max(1, ...registrations.map(({ count }) => count))

  if (registrations.length === 0) return null

  return (
    <section className="mt-6 rounded-xl border border-[var(--admin-line)] bg-[var(--admin-surface)] p-4">
      <h2 className="m-0! font-serif! text-xl! font-semibold! text-inherit!">
        New registrations · Last 7 days
      </h2>
      <ul
        className="mt-4 grid grid-cols-7 gap-1 sm:gap-3"
        onMouseLeave={() => setActiveBar(null)}
      >
        {registrations.map(({ date, count }, index) => {
          const isActive = activeBar === index
          const isNeighbor = activeBar !== null && Math.abs(activeBar - index) === 1
          const day = new Date(date).toLocaleDateString('en', {
            weekday: 'short',
            timeZone: 'UTC',
          })

          const barStyle = isActive
            ? 'scale-x-110 bg-[var(--admin-gold)]'
            : isNeighbor
              ? 'scale-x-105 bg-[var(--admin-text)]/25'
              : activeBar === null
                ? 'bg-[var(--admin-text)]/35'
                : 'bg-[var(--admin-text)]/10'

          return (
            <li key={date} className="min-w-0">
              <button
                type="button"
                aria-label={`${date}: ${count} registrations`}
                onMouseEnter={() => setActiveBar(index)}
                onFocus={() => setActiveBar(index)}
                onBlur={() => setActiveBar(null)}
                onClick={() => setActiveBar(index)}
                className="relative flex w-full flex-col items-center gap-2 rounded-lg px-0.5 pt-7 pb-1"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 rounded-md bg-[var(--admin-text)] px-2 py-0.5 text-xs tabular-nums text-[var(--admin-surface)] motion-safe:transition-[opacity,translate] motion-safe:duration-200 ${isActive ? 'opacity-100' : 'translate-y-1 opacity-0'
                    }`}
                >
                  {count}
                </span>

                <span className="flex h-24 w-full items-end justify-center border-b border-[var(--admin-line)]">
                  <span
                    aria-hidden="true"
                    className={`registration-bar w-full max-w-10 origin-bottom rounded-full motion-safe:transition-[background-color,scale] motion-safe:duration-300 ${barStyle}`}
                    style={{ height: `${(count / maxCount) * 100}%` }}
                  />
                </span>

                <span className="text-[10px] text-[var(--admin-muted)] sm:text-xs">{day}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
