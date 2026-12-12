import { Navigate } from 'react-router'
import { useSelector } from 'react-redux'
import SessionStatus from '../auth/SessionStatus'

export default function RequireAdmin({ children }) {
  const { status, user } = useSelector((state) => state.auth)

  if (status === 'checking' || status === 'idle') return <SessionStatus />

  if (status === 'error') return <SessionStatus failed />
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <p role="alert">This page is for admins only.</p>

  return children
}
