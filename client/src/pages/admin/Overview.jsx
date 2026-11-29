import { useEffect, useState } from 'react'
import api from '../../api'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import RegistrationChart from '../../components/admin/overview/RegistrationChart'

const cards = [
  { title: 'Total users', key: 'total_users' },
  { title: 'New registrations', key: 'new_registrations' },
  { title: 'Active users', key: 'active_users' },
]


export default function Overview() {
  const [overview, setOverview] = useState(null)
  const [countProgress, setCountProgress] = useState(0)
  useEffect(() => {
    api.get('/api/admin/overview')
      .then(({ data }) => setOverview(data))
      .catch((error) => console.error('Could not load overview', error))
  }, []);

  useEffect(() => {
    if (!overview) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCountProgress(1)
      return
    }

    let frameId
    const start = performance.now()

    function animate(now) {
      const progress = Math.min((now - start) / 720, 1)
      setCountProgress(1 - (1 - progress) ** 3)

      if (progress < 1) {
        frameId = requestAnimationFrame(animate)
      }
    }

    frameId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frameId)
  }, [overview])

  const registrations = overview?.registrations_by_day ?? []

  return (
    <div className="pb-6">
      <AdminPageHeader title="Overview" />

      <section aria-label="Overview cards" className="grid gap-3 lg:grid-cols-3 lg:gap-5">
        {cards.map(({ title, key }) => (
          <article key={key} className="min-h-28 rounded-xl border border-[var(--admin-line)] bg-[var(--admin-surface)] p-3 sm:min-h-36 sm:p-5">
            <span aria-hidden="true" className="mb-4 block h-1 w-7 rounded-full bg-[var(--admin-gold)]" />
            <h2 className="m-0! text-sm! font-semibold! text-[var(--admin-muted)]!">{title}</h2>
            <p className="mt-2 text-3xl font-semibold tabular-nums">
              <span aria-hidden="true">
                {overview ? Math.round(overview[key] * countProgress) : '—'}
              </span>
              <span className="sr-only">
                {overview ? overview[key] : 'Loading'}
              </span>
            </p>
          </article>
        ))}
      </section>

      <RegistrationChart registrations={registrations} />

      <section aria-labelledby="recent-users-title" className="mt-6 overflow-hidden rounded-xl border border-[var(--admin-line)] bg-[var(--admin-surface)]">
        <h2 id="recent-users-title" className="m-0! px-3 py-4 font-serif! text-xl! text-inherit! sm:px-5">
          Recent users
        </h2>
        <div className="admin-record-scroll" role="region" aria-labelledby="recent-users-title" tabIndex={0}>
          <table aria-labelledby="recent-users-title" className="w-full text-left text-xs sm:text-sm">
            <thead className="sticky top-0 z-10 border-y border-[var(--admin-line)] bg-[var(--admin-canvas)] text-[var(--admin-muted)]">
              <tr>
                <th scope="col" className="px-3 py-3 sm:px-5">Name</th>
                <th scope="col" className="px-3 py-3 sm:px-5">Email</th>
                <th scope="col" className="px-3 py-3 sm:px-5">Role</th>
              </tr>
            </thead>
            <tbody>
              {overview?.recent_users.map((user) => (
                <tr key={user.id} className="border-b border-[var(--admin-line)]">
                  <td className="px-3 py-3 sm:px-5">{user.name}</td>
                  <td className="px-3 py-3 sm:px-5">{user.email}</td>
                  <td className="px-3 py-3 sm:px-5">{user.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
