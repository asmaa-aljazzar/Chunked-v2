import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, Outlet } from 'react-router'
import { useDispatch, useSelector } from 'react-redux'
import { Toaster } from 'sonner'
import api from '../../api'
import Icon from '../../components/ui/Icon'
import AiUsageIndicator from '../../components/ui/AiUsageIndicator'
import SessionStatus from '../../components/auth/SessionStatus'
import UserNavigation from '../../components/user/UserNavigation'
import Wordmark from '../../components/user/Wordmark'
import SoundToggle from '../../components/user/SoundToggle'
import NavigationGrip from '../../components/user/NavigationGrip'
import ActivityStreak from '../../components/user/ActivityStreak'
import { clearSessionUser } from '../../features/auth/authSlice'
import useSoundEffects from '../../hooks/useSoundEffects'
import useActivityStreak from '../../hooks/useActivityStreak'
import CompletionConfetti from '../../components/user/CompletionConfetti'

const navKey = 'chunked:navigation-position'
const collapsedKey = 'chunked:sidebar-collapsed'

function readNavPosition() {
  try {
    return localStorage.getItem(navKey) === 'top' ? 'top' : 'sidebar'
  } catch {
    return 'sidebar'
  }
}

export default function UserLayout() {
  const dispatch = useDispatch()
  const { status, user } = useSelector((state) => state.auth)
  const signingOut = useRef(false)
  const [signOutError, setSignOutError] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [navPosition, updateNavPosition] = useState(readNavPosition)
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(collapsedKey) === 'true' } catch { return false }
  })
  const [edgeOpen, setEdgeOpen] = useState(false)
  const collapsedButton = useRef(null)
  const sidebarButton = useRef(null)
  const restoreSidebarFocus = useRef(false)
  const activity = useActivityStreak(user?.email_verified_at ? user.id : null)
  const [celebration, setCelebration] = useState(null)
  const celebrationId = useRef(0)
  const { muted, toggleSound, playSound } = useSoundEffects()
  const top = navPosition === 'top'

  useEffect(() => {
    if (!restoreSidebarFocus.current) return
    restoreSidebarFocus.current = false
    const button = collapsed ? collapsedButton : sidebarButton
    button.current?.focus()
  }, [collapsed])

  useEffect(() => {
    if (!celebration) return
    const timer = window.setTimeout(() => setCelebration(null), celebration.large ? 2450 : 750)
    return () => window.clearTimeout(timer)
  }, [celebration])

  function celebrateHabit({ previous, amount, target }, origin) {
    const exceeded = amount > target && amount > previous
    if (!exceeded && !(previous < target && amount >= target)) return
    setCelebration({
      id: ++celebrationId.current, large: false,
      x: origin ? origin.left + origin.width / 2 : window.innerWidth / 2,
      y: origin ? origin.top + origin.height / 2 : window.innerHeight / 2,
    })
    playSound(exceeded ? 'habit-victory' : 'habit-hey')
  }

  function celebrateGoal(title) {
    setCelebration({ id: ++celebrationId.current, large: true, label: `Goal completed: ${title}` })
    playSound('day-complete')
  }

  function toggleSidebar() {
    const next = !collapsed
    restoreSidebarFocus.current = true
    setCollapsed(next)
    setEdgeOpen(false)
    try { localStorage.setItem(collapsedKey, String(next)) } catch { /* Use the current session state. */ }
  }

  function setNavPosition(position) {
    setEdgeOpen(false)
    updateNavPosition(position)
    try {
      localStorage.setItem(navKey, position)
    } catch {
      // The new layout still applies for the current visit.
    }
  }

  async function signOut() {
    if (signingOut.current) return
    signingOut.current = true
    setIsSigningOut(true)
    setSignOutError(false)
    try {
      await api.post('/logout')
      dispatch(clearSessionUser())
    } catch (error) {
      if (error.response?.status === 401) dispatch(clearSessionUser())
      else setSignOutError(true)
    } finally {
      signingOut.current = false
      setIsSigningOut(false)
    }
  }

  if (status === 'checking' || status === 'idle') return <SessionStatus />
  if (status === 'error') return <SessionStatus failed />
  if (!user) return <Navigate to="/login" replace />
  if (!user.email_verified_at) return <Navigate to="/login" replace />

  return (
    <div className="chunked-user-shell app-shell grain flex">
      <Toaster position="bottom-right" toastOptions={{ className: 'surface border-soft rounded-xl' }} />
      <CompletionConfetti celebration={celebration} />
      {!top && collapsed && <>
        <div aria-hidden="true" className="fixed inset-y-0 left-0 z-30 hidden w-2 md:block"
          onPointerEnter={(event) => { if (event.pointerType === 'mouse') setEdgeOpen(true) }} />
        <button type="button" ref={collapsedButton} aria-label="Open sidebar" title="Open sidebar" onClick={toggleSidebar}
          className={`fixed left-0 top-3 z-30 hidden rounded-r-lg border border-soft bg-[#eeede3] p-2 text-[var(--primary)] hover:bg-[#eaf0e8] ${edgeOpen ? '' : 'md:block'}`}>
          <Icon name="sidebar" size={20} />
        </button>
      </>}
      {!top && (!collapsed || edgeOpen) && <aside aria-label="Sidebar"
        onPointerLeave={(event) => { if (collapsed && event.pointerType === 'mouse' && !event.currentTarget.contains(document.activeElement)) setEdgeOpen(false) }}
        onBlur={(event) => { if (collapsed && !event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(':hover')) setEdgeOpen(false) }}
        onKeyDown={(event) => { if (collapsed && event.key === 'Escape') { setEdgeOpen(false); requestAnimationFrame(() => collapsedButton.current?.focus()) } }}
        className={`sidebar user-navigation-surface hidden flex-col gap-5 border-e border-soft px-4 pb-4 pt-5 md:flex ${collapsed ? 'sidebar-overlay' : ''}`}>
        <header className="flex shrink-0 items-center justify-between gap-2 px-1">
          <Wordmark size={33} />
          <button type="button" ref={sidebarButton} aria-label={collapsed ? 'Keep sidebar open' : 'Close sidebar'}
            title={collapsed ? 'Keep sidebar open' : 'Close sidebar'} onClick={toggleSidebar}
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-soft text-[#536354] hover:bg-current/5"><Icon name="sidebar" size={19} /></button>
        </header>

        <div className="shrink-0"><UserNavigation onNavigate={() => setEdgeOpen(false)} /></div>

        <div className="mt-auto shrink-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <ActivityStreak activity={activity} /><AiUsageIndicator compact />
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-soft pt-2">
            <SoundToggle muted={muted} onToggle={toggleSound} />
            <NavigationGrip position={navPosition} onDock={setNavPosition} />
          </div>
          <div className="flex items-center gap-1 border-t border-soft pt-3">
            <Link to="/settings" onClick={() => setEdgeOpen(false)} className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 no-underline hover:bg-current/5" aria-label="Open account settings">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e5c8b7] text-xs font-semibold text-[#294238]">{user.name?.slice(0, 1).toUpperCase() || 'Y'}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold">{user.name || 'Account'}</span>
                {user.email && <span className="block truncate text-[10px] text-muted" title={user.email}>{user.email}</span>}
              </span>
            </Link>
            <button type="button" onClick={signOut} disabled={isSigningOut} aria-label={isSigningOut ? 'Signing out' : 'Sign out'}
              title="Sign out" className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-current/5 disabled:opacity-60"><Icon name="logout" /></button>
          </div>
        </div>
        {signOutError && <p role="alert" className="mt-2 text-xs text-[#a34f43]">Could not sign out. Try again.</p>}
      </aside>}

      <div className="min-w-0 flex-1">
        {top && <header className="user-navigation-surface hidden min-h-[72px] items-center justify-between gap-2 border-b border-soft px-4 md:flex lg:gap-4 lg:px-8">
          <div className="flex shrink-0 items-center gap-1">
            <NavigationGrip position={navPosition} onDock={setNavPosition} />
            <Wordmark />
          </div>
          <UserNavigation horizontal />
          <div className="flex shrink-0 items-center gap-1">
            <AiUsageIndicator compact />
            <ActivityStreak activity={activity} compact />
            <SoundToggle muted={muted} onToggle={toggleSound} compact />
            <Link to="/settings" className="hidden items-center gap-1.5 rounded-full text-xs text-muted no-underline lg:flex" aria-label="Open settings">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e5c8b7] font-semibold text-[#294238]">{user.name?.slice(0, 1).toUpperCase() || 'Y'}</span>
              <span className="hidden max-w-24 truncate 2xl:block">{user.name || 'Your day'}</span>
            </Link>
            <button type="button" onClick={signOut} disabled={isSigningOut} aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-muted hover:bg-current/5"><Icon name="logout" /></button>
          </div>
        </header>}
        <header className="user-navigation-surface flex h-[68px] items-center justify-between border-b border-[#deddd0] px-5 md:hidden">
          <button type="button" onClick={() => setMobileOpen((open) => !open)} className="rounded-xl p-2 text-[#536354]" aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}>
            <Icon name={mobileOpen ? 'close' : 'menu'} size={19} />
          </button>
          <Wordmark />
          <div className="flex items-center">
            <SoundToggle muted={muted} onToggle={toggleSound} compact />
            <Link to="/settings" className="rounded-xl p-2 text-muted" aria-label="Settings"><Icon name="settings" size={18} /></Link>
          </div>
        </header>
        <div className="user-navigation-surface flex items-center justify-between gap-2 border-b border-[#deddd0] px-5 py-2 md:hidden">
          <AiUsageIndicator compact /><ActivityStreak activity={activity} />
        </div>

        {mobileOpen && <div className="user-navigation-surface fixed inset-0 z-40 overflow-y-auto p-6 text-[#253a30] md:hidden">
          <div className="flex items-center justify-between"><Wordmark /><button type="button" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-muted hover:bg-[#eaf0e8]" aria-label="Close navigation"><Icon name="close" /></button></div>
          <div className="mt-12"><UserNavigation onNavigate={() => setMobileOpen(false)} /></div>
          <div className="mt-4"><SoundToggle muted={muted} onToggle={toggleSound} /></div>
          <p className="mt-10 max-w-xs text-sm leading-6 text-muted">Your day is a guide, not a scorecard. Plans can change.</p>
          <button type="button" onClick={signOut} className="mt-8 rounded-lg px-2 py-1 text-sm text-muted">Sign out</button>
        </div>}

        <main className="main-canvas min-h-[calc(100dvh-68px)]">
          {signOutError && <p role="alert" className="mx-auto max-w-[1070px] px-5 pt-4 text-xs text-[#a34f43]">Could not sign out. Try again.</p>}
          <Outlet context={{ muted, toggleSound, playSound, navPosition, setNavPosition,
            habitCelebration: celebration?.large ? null : celebration, celebrateHabit, celebrateGoal }} />
        </main>
      </div>
    </div>
  )
}
