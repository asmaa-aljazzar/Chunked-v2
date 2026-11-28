import AdminLayout from './layouts/AdminLayout'
import Overview from './pages/admin/Overview'
import Users from './pages/admin/Users'
import AuthPage from './pages/auth/AuthPage'
import './App.css'

const adminPages = {
  '/admin': { title: 'Overview', Page: Overview },
  '/admin/users': { title: 'Users', Page: Users },
}

export default function App() {
  const path = window.location.pathname.replace(/\/$/, '')
  const adminPage = adminPages[path]

  if (!adminPage) {
    return <AuthPage />
  }

  const { title, Page } = adminPage

  return (
    <AdminLayout activePage={title}>
      <Page />
    </AdminLayout>
  )
}
