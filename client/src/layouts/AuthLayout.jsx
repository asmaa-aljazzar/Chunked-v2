import { useEffect, useState } from 'react'
import './AuthLayout.css'

export default function AuthLayout({ login, register }) {
  const [isLogin, setIsLogin] = useState(() => window.location.pathname === '/login')
  const nextPath = isLogin ? '/register' : '/login'

  useEffect(() => {
    function syncMode() {
      setIsLogin(window.location.pathname === '/login')
    }

    window.addEventListener('popstate', syncMode)
    return () => window.removeEventListener('popstate', syncMode)
  }, [])

  function switchMode(event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }

    event.preventDefault()
    window.history.pushState(null, '', nextPath)
    setIsLogin(nextPath === '/login')
  }

  return (
    <main className="chunked-auth">
      <div className="chunked-auth__card" data-mode={isLogin ? 'login' : 'register'}>
        <div className="chunked-auth__forms">
          <div className="chunked-auth__form" inert={!isLogin} aria-hidden={!isLogin}>
            {login}
          </div>
          <div className="chunked-auth__form" inert={isLogin} aria-hidden={isLogin}>
            {register}
          </div>
        </div>

        <aside className="chunked-auth__panel">
          <div className="chunked-auth__panel-content">
            <span className="chunked-auth__brand">Chunked</span>
            <h1>One chunk at a time.</h1>
            <p>{isLogin ? 'New to Chunked?' : 'Already have an account?'}</p>
            <a href={nextPath} onClick={switchMode}>
              {isLogin ? 'Sign up' : 'Sign in'}
            </a>
          </div>
        </aside>
      </div>
    </main>
  )
}
