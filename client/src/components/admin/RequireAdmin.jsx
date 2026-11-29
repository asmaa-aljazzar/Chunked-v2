import { useContext } from 'react'
import { Navigate } from 'react-router'
import AuthSessionContext from '../auth/AuthSessionContext'
import AdminLoading from './AdminLoading'

export default function RequireAdmin({ children }) {
  const { status, user } = useContext(AuthSessionContext)

  if (status === 'checking') {
    return (
      <div className="chunked-admin min-h-dvh bg-[var(--admin-canvas)] px-6 py-9 text-[var(--admin-text)]">
        <div className="mx-auto max-w-7xl">
          <AdminLoading label="Checking your session" />
        </div>
      </div>
    )
  }

  if (status === 'error') return <p role="alert">Could not check your session. Try refreshing.</p>
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <p role="alert">This page is for admins only.</p>

  return children
}
