import { useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useDispatch, useSelector } from 'react-redux'
import api from '../../api'
import { setSessionUser } from '../../features/auth/authSlice'
import SessionStatus from '../../components/auth/SessionStatus'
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
  const dispatch = useDispatch()
  const { status, user } = useSelector((state) => state.auth)
  const submitting = useRef(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const navigate = useNavigate()
  async function submitAuth(path, fields) {
    if (submitting.current) return
    submitting.current = true
    setIsSubmitting(true)

    try {
      await api.get('/sanctum/csrf-cookie')
      await api.post(path, fields)

      if (path === '/register') {
        navigate('/check-inbox', { replace: true })
        return
      }

      const { data } = await api.get('/api/user')
      dispatch(setSessionUser(data))
    } finally {
      submitting.current = false
      setIsSubmitting(false)
    }
  }

  if (status === 'checking') return <AuthLayout login={<AuthPending />} register={<AuthPending />} />
  if (status === 'error') return <SessionStatus failed />
  if (user?.role === 'admin') return <Navigate to='/admin' replace />
  if (user && !user.email_verified_at) return <main>Check your inbox to verify your email.</main>
  if (user) return <Navigate to="/day" />

  return (
    <AuthLayout
      login={<Login submitAuth={submitAuth} isSubmitting={isSubmitting} />}
      register={<Register submitAuth={submitAuth} isSubmitting={isSubmitting} />}
    />
  )
}
