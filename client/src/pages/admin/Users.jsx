import { useEffect, useState } from 'react'
import api from '../../api'
import AdminLoading from '../../components/admin/AdminLoading'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import AdminPagination from '../../components/admin/AdminPagination'

export default function Users() {
  const [usersPage, setUsersPage] = useState(null)
  const [page, setPage] = useState(1)
  const [loadError, setLoadError] = useState('')
  

  useEffect(() => {
    setLoadError('')
    api.get('/api/admin/users', { params: { page } })
      .then(({ data }) => setUsersPage(data))
      .catch(() => setLoadError('Could not load users.'))
  }, [page])

  return (
    <>
      <AdminPageHeader title="Users" />

      <div className="admin-record-scroll users-table-scroll rounded-xl border border-[var(--admin-line)] bg-[var(--admin-surface)]" role="region" aria-label="Users table" tabIndex={0}>
        <table aria-label="Users" className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[var(--admin-canvas)] text-[var(--admin-muted)]">
            <tr>
              <th scope="col" className="px-4 py-3">Name</th>
              <th scope="col" className="px-4 py-3">Email</th>
              <th scope="col" className="px-4 py-3">Role</th>
              <th scope="col" className="px-4 py-3">Joined</th>
            </tr>
          </thead>

          <tbody>
            {usersPage?.data.map((user) => (
              <tr key={user.id} className="border-t border-[var(--admin-line)]">
                <td className="px-4 py-3">{user.name}</td>
                <td className="px-4 py-3">{user.email}</td>
                <td className="px-4 py-3 capitalize">{user.role}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  {user.created_at
                    ? new Date(user.created_at).toLocaleDateString()
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!usersPage && !loadError && <AdminLoading label="Loading users" />}
        {loadError && <p role="alert" className="px-4 py-3">{loadError}</p>}
      </div>
      
      {usersPage && (
        <AdminPagination
          label="Users pagination"
          page={page}
          lastPage={usersPage.last_page}
          onPageChange={setPage}
        />
      )}
    </>
  )
}
