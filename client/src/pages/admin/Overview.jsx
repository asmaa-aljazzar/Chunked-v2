const cards = ['Total users', 'New registrations', 'Active users']

export default function Overview() {
  return (
    <>
      <h1 className="m-0! mb-7! font-serif! text-3xl! text-inherit! sm:text-5xl!">Overview</h1>

      <section aria-label="Overview cards" className="grid gap-3 lg:grid-cols-3 lg:gap-5">
        {cards.map((title) => (
          <article key={title} className="min-h-28 rounded-xl border border-[var(--admin-line)] bg-[var(--admin-surface)] p-3 sm:min-h-36 sm:p-5">
            <span aria-hidden="true" className="mb-4 block h-1 w-7 rounded-full bg-[var(--admin-gold)]" />
            <h2 className="m-0! text-sm! font-semibold! text-[var(--admin-muted)]!">{title}</h2>
            {/* Add the card value here. */}
          </article>
        ))}
      </section>

      <section aria-labelledby="recent-users-title" className="mt-6 overflow-hidden rounded-xl border border-[var(--admin-line)] bg-[var(--admin-surface)]">
        <h2 id="recent-users-title" className="m-0! px-3 py-4 font-serif! text-xl! text-inherit! sm:px-5">
          Recent users
        </h2>
        <div className="min-h-44 overflow-x-auto">
          <table aria-labelledby="recent-users-title" className="w-full text-left text-xs sm:text-sm">
            <thead className="border-y border-[var(--admin-line)] bg-[var(--admin-canvas)] text-[var(--admin-muted)]">
              <tr>
                <th scope="col" className="px-3 py-3 sm:px-5">Name</th>
                <th scope="col" className="px-3 py-3 sm:px-5">Email</th>
                <th scope="col" className="px-3 py-3 sm:px-5">Role</th>
              </tr>
            </thead>
            <tbody>{/* Render real user rows here. */}</tbody>
          </table>
        </div>
      </section>
    </>
  )
}
