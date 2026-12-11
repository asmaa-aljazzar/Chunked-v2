import { Link, useLocation } from 'react-router'
import Icon from '../ui/Icon'

const navigation = [
  { label: 'Day', icon: 'compass', href: '/day' },
  { label: 'Goals', icon: 'goals', href: '/goals' },
  { label: 'Habits', icon: 'repeat', href: '/habits' },
  { label: 'Reflections', icon: 'book' },
  { label: 'Focus Room', detail: 'Current chunk', icon: 'play' },
  { label: 'Settings', icon: 'settings', href: '/settings' },
]

export default function UserNavigation({ onNavigate, horizontal = false }) {
  const { pathname } = useLocation()
  return (
    <nav className={horizontal ? 'flex min-w-0 items-center gap-1 overflow-x-auto py-1' : 'flex flex-col gap-1.5'} aria-label="Main navigation">
      {navigation.map(({ href, label, detail, icon }) => {
        const active = Boolean(href && (pathname === href || pathname.startsWith(`${href}/`)))
        const layout = horizontal
          ? 'shrink-0 gap-1.5 rounded-full px-2.5 py-2 text-xs xl:px-3'
          : 'min-h-10 gap-2.5 rounded-lg px-3 py-2 text-sm'
        const className = `flex items-center no-underline transition-colors ${layout} ${active ? 'bg-[#dedfcd] font-semibold text-[#344d3e]' : 'text-muted'}`
        const content = (
          <>
            <Icon name={icon} />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{label}</span>
              {detail && <span className="mt-0.5 block truncate text-[10px] font-normal leading-4 text-muted">{detail}</span>}
            </span>
            {active && !horizontal && <span className="ml-auto size-1.5 shrink-0 rounded-full bg-[#697d63]" />}
          </>
        )

        return (
          <div key={label}>
            {href
              ? <Link to={href} onClick={onNavigate} className={`${className} ${active ? '' : 'hover:bg-[#e6e6d7]'}`} aria-current={active ? 'page' : undefined}>{content}</Link>
              : <div className={`${className} cursor-default`} aria-disabled="true">{content}</div>}
          </div>
        )
      })}
    </nav>
  )
}
