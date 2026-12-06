import { useContext, useRef, useState } from 'react'
import { Navigate, Outlet } from 'react-router'
import AuthSessionContext from '../../components/auth/AuthSessionContext'
import api from '../../api'

export default function UserLayout() {
  const { status, user, setSessionUser } = useContext(AuthSessionContext)
  const signingOut = useRef(false)
  const [signOutStatus, setSignOutStatus] = useState('idle')

  async function signOut() {
    if (signingOut.current) return
    signingOut.current = true
    setSignOutStatus('pending')

    try {
      await api.post('/logout')
      setSessionUser(null)
    } catch (error) {
      if (error.response?.status === 401) setSessionUser(null)
      else setSignOutStatus('error')
    } finally {
      signingOut.current = false
    }
  }

  if (status === 'checking') return <main role="status">Checking your session…</main>
  if (status === 'error') return <main role="alert">Could not check your session. Refresh to try again.</main>
  if (!user) return <Navigate to="/login" replace />
  if (!user.email_verified_at) return <Navigate to="/login" replace />

  return (
    <div className="min-h-dvh text-start">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4 sm:px-8">
        <span className="font-semibold text-[var(--text-h)]">Chunked</span>
        <button
          type="button"
          className="rounded-lg border border-[var(--border)] px-3 py-2 disabled:opacity-60"
          onClick={signOut}
          disabled={signOutStatus === 'pending'}
        >
          {signOutStatus === 'pending' ? 'Signing out…' : 'Sign out'}
        </button>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        {signOutStatus === 'error' && <p role="alert">Could not sign out. Try again.</p>}
        <Outlet />
      </main>
    </div>
  )
}
