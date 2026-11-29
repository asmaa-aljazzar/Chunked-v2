import { useContext } from 'react'
import { Navigate, useNavigate } from 'react-router'
import AuthSessionContext from '../../components/auth/AuthSessionContext'
import AuthLayout from '../../layouts/auth/AuthLayout'
import Login from './Login'
import Register from './Register'

function AuthPending() {
  return (
    <section className="chunked-auth__fields grid gap-3" role="status">
      <span className="sr-only">Checking your session</span>
      <div aria-hidden="true" className="h-9 w-28 rounded-lg bg-current/10" />
      <div aria-hidden="true" className="h-10 rounded-lg bg-current/5" />
      <div aria-hidden="true" className="h-10 rounded-lg bg-current/5" />
    </section>
  )
}

export default function AuthPage() {
  const { status, user, setSessionUser } = useContext(AuthSessionContext)
  const navigate = useNavigate()

  function handleLogin(loggedInUser) {
    setSessionUser(loggedInUser)
    if (loggedInUser.role === 'admin') navigate('/admin', { replace: true })
  }

  if (status === 'checking') return <AuthLayout login={<AuthPending />} register={<AuthPending />} />
  if (user?.role === 'admin') return <Navigate to="/admin" replace />

  return <AuthLayout login={<Login onLogin={handleLogin} />} register={<Register />} />
}
