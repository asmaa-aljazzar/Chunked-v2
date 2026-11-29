import { Link, useLocation } from 'react-router'
import './AuthLayout.css'

export default function AuthLayout({ login, register }) {
  const { pathname } = useLocation()
  const isLogin = pathname === '/login'
  const nextPath = isLogin ? '/register' : '/login'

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
            <Link to={nextPath}>
              {isLogin ? 'Sign up' : 'Sign in'}
            </Link>
          </div>
        </aside>
      </div>
    </main>
  )
}
