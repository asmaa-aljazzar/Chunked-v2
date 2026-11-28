import { useState } from 'react'
import AdminHeader from '../components/admin/AdminHeader'
import AdminSidebar from '../components/admin/AdminSidebar'
import './AdminLayout.css'

export default function AdminLayout({ activePage, children }) {
  const [collapsed, setCollapsed] = useState(() => window.matchMedia('(max-width: 639px)').matches)
  const [dark, setDark] = useState(false)

  return (
    <div className="chunked-admin flex min-h-dvh bg-[var(--admin-canvas)] text-[var(--admin-text)]"
      data-theme={dark ? 'dark' : 'light'}>
      <AdminSidebar activePage={activePage} collapsed={collapsed}
        onToggle={() => setCollapsed((current) => !current)} />
      <div className="min-w-0 grow">
        <AdminHeader activePage={activePage} dark={dark} onToggleTheme={() => setDark((current) => !current)} />
        <main className="mx-auto w-full max-w-7xl px-3 py-6 sm:px-8 sm:py-9">
          {children}
        </main>
      </div>
    </div>
  )
}
