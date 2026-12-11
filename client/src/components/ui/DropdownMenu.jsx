import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon'

export default function DropdownMenu({ label, items, portal = false }) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const containerRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const focusEdge = useRef('first')

  useEffect(() => {
    if (!open) return
    function positionMenu() {
      if (!portal || !menuRef.current || !triggerRef.current) return
      const menu = menuRef.current
      const anchor = triggerRef.current.getBoundingClientRect()
      menu.style.maxHeight = `${Math.max(0, window.innerHeight - 32)}px`
      menu.style.overflowY = 'auto'
      const bounds = menu.getBoundingClientRect()
      const left = Math.max(16, Math.min(anchor.right - bounds.width, window.innerWidth - bounds.width - 16))
      const top = anchor.bottom + bounds.height + 8 <= window.innerHeight - 16
        ? anchor.bottom + 8 : Math.max(16, anchor.top - bounds.height - 8)
      menu.style.left = `${left}px`
      menu.style.top = `${top}px`
    }
    positionMenu()
    const buttons = menuRef.current?.querySelectorAll('[role="menuitem"]:not(:disabled)')
    const initial = focusEdge.current === 'last' ? buttons?.[buttons.length - 1] : buttons?.[0]
    initial?.focus({ preventScroll: true })

    function dismissOutside(event) {
      if (!containerRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setOpen(false)
    }
    function dismissEscape(event) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      triggerRef.current?.focus()
    }

    document.addEventListener('pointerdown', dismissOutside, true)
    document.addEventListener('keydown', dismissEscape, true)
    function dismissOnScroll(event) {
      if (portal && !menuRef.current?.contains(event.target)) setOpen(false)
    }
    window.addEventListener('resize', positionMenu)
    window.addEventListener('scroll', dismissOnScroll, true)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside, true)
      document.removeEventListener('keydown', dismissEscape, true)
      window.removeEventListener('resize', positionMenu)
      window.removeEventListener('scroll', dismissOnScroll, true)
    }
  }, [open, portal])

  function navigateMenu(event) {
    const buttons = [...menuRef.current.querySelectorAll('[role="menuitem"]:not(:disabled)')]
    const index = buttons.indexOf(document.activeElement)
    let next
    if (event.key === 'ArrowDown') next = (index + 1) % buttons.length
    if (event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = buttons.length - 1
    if (next != null) {
      event.preventDefault()
      buttons[next]?.focus()
    }
  }

  const menu = open && <div ref={menuRef} id={menuId} role="menu" aria-label={label} onKeyDown={navigateMenu} className={`surface w-44 max-w-[calc(100dvw-2rem)] rounded-xl border border-soft p-1.5 shadow-lg ${portal ? 'fixed z-[120]' : 'absolute right-0 top-full z-30 mt-1'}`}>
    {items.map((item) => <button key={item.label} type="button" role="menuitem" disabled={item.disabled} onClick={() => {
      triggerRef.current?.focus({ preventScroll: true })
      setOpen(false)
      item.onSelect()
    }} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs disabled:opacity-50 ${item.danger ? 'text-[#a34f43] hover:bg-[#f6e9e4] focus:bg-[#f6e9e4]' : 'text-[#253a30] hover:bg-[#eeeee5] focus:bg-[#eeeee5]'}`}>
      {item.icon && <Icon name={item.icon} size={13} />}{item.label}
    </button>)}
  </div>

  return (
    <div ref={containerRef} className="relative shrink-0" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget) && !menuRef.current?.contains(event.relatedTarget)) setOpen(false)
    }}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => { focusEdge.current = 'first'; setOpen((value) => !value) }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            focusEdge.current = event.key === 'ArrowUp' ? 'last' : 'first'
            setOpen(true)
          }
        }}
        className="rounded-lg p-1.5 text-muted opacity-60 hover:bg-[#e6e8de] hover:opacity-100"
      >
        <Icon name="more" size={16} />
      </button>
      {portal ? createPortal(<div className="chunked-user-shell contents">{menu}</div>, document.body) : menu}
    </div>
  )
}
