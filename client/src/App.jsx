import AdminLayout from './layouts/admin/AdminLayout'
import Overview from './pages/admin/Overview'
import Users from './pages/admin/Users'
import AuthPage from './pages/auth/AuthPage'
import ResendVerification from './pages/auth/ResendVerification'
import { Route, Routes, Link } from 'react-router'
import RequireAdmin from './components/admin/RequireAdmin'
import Plans from './pages/admin/Plans'
import Themes from './pages/admin/Themes'
import UserLayout from './layouts/user/UserLayout'
// import Day from './pages/user/Day'

import './App.css'
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AuthPage />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<AuthPage />} />
      <Route
        path="/check-inbox"
        element={
          <main>
            <h1>Check your inbox</h1>
            <p>Open the link we sent you to verify your email.</p>
            <p><Link to="/resend-verification">Request a new verification link</Link></p>
            <Link to="/login">Go to sign in</Link>
          </main>
        }
      />
      <Route
        path="/verification-link-invalid"
        element={
          <main>
            <h1>This verification link is invalid or has expired.</h1>
            <p><Link to="/resend-verification">Request a new verification link</Link></p>
            <Link to="/login">Go to sign in</Link>
          </main>
        }
      />
      <Route path="/resend-verification" element={<ResendVerification />} />
      <Route element={<UserLayout />}>
        <Route path="/day" element={"Day comming soon..."} />
      </Route>

      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<Overview />} />
        <Route path="users" element={<Users />} />
        <Route path="plans" element={<Plans />} />
        <Route path="themes" element={<Themes />} />
      </Route>
    </Routes>
  )
}
