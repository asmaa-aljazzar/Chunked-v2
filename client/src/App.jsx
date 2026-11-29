import AdminLayout from './layouts/admin/AdminLayout'
import Overview from './pages/admin/Overview'
import Users from './pages/admin/Users'
import AuthPage from './pages/auth/AuthPage'
import { Route, Routes } from 'react-router'
import RequireAdmin from './components/admin/RequireAdmin'
import Plans from './pages/admin/Plans'
import Themes from './pages/admin/Themes'

import './App.css'
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AuthPage />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<AuthPage />} />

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