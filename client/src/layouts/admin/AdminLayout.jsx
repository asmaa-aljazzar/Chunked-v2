import { useState } from 'react'
import AdminHeader from '../../components/admin/AdminHeader'
import AdminSidebar from '../../components/admin/AdminSidebar'
import { Outlet, useLocation } from 'react-router'
import { Toaster } from 'sonner'

import './AdminLayout.css'

export default function AdminLayout() {
  const { pathname } = useLocation()

  const activePage = {
    '/admin': 'Overview',
    '/admin/users': 'Users',
    '/admin/plans': 'Plans',
    '/admin/themes': 'Themes',
  }[pathname]

  const [collapsed, setCollapsed] = useState(() => window.matchMedia('(max-width: 639px)').matches)
  const [dark, setDark] = useState(false)

  return (
    <div className="chunked-admin flex h-dvh overflow-hidden bg-[var(--admin-canvas)] text-[var(--admin-text)]"
      data-theme={dark ? 'dark' : 'light'}>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'var(--admin-surface)',
            color: 'var(--admin-text)',
            border: '1px solid var(--admin-line)',
            borderRadius: '0.75rem',
          },
        }}
      />
      <AdminSidebar activePage={activePage} collapsed={collapsed}
        onToggle={() => setCollapsed((current) => !current)} />
      <div className="admin-workspace flex min-h-0 min-w-0 flex-1 flex-col">
        <AdminHeader activePage={activePage} dark={dark} onToggleTheme={() => setDark((current) => !current)} />
        <main className="admin-main mx-auto min-h-0 w-full max-w-7xl flex-1 overflow-y-auto px-3 py-6 sm:px-8 sm:py-9">
          <div key={pathname} className="admin-route-content">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
