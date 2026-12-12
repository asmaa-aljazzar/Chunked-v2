import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'

export default function Modal({ eyebrow, title, titleAside, titleClassName = 'mt-2 text-3xl font-normal text-[var(--theme-text,#253a30)]', onClose, children, className = '', rightInset }) {
  const titleId = useId()
  const dialogRef = useRef(null)
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const previouslyFocused = document.activeElement
    // Lock the viewport without making body a new scroll container for
    // sticky elements such as the navigation sidebar.
    const scrollRoot = document.documentElement
    const originalOverflow = scrollRoot.style.overflow
    scrollRoot.style.overflow = 'hidden'
    dialogRef.current?.focus({ preventScroll: true })
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') closeRef.current()
      if (event.key === 'Tab') {
        const focusable = [...(dialogRef.current?.querySelectorAll('button, a[href], input, select, textarea, [tabindex="0"]') ?? [])]
          .filter((element) => !element.matches(':disabled') && element.getClientRects().length > 0)
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (!first) {
          event.preventDefault()
        } else if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialogRef.current)) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      scrollRoot.style.overflow = originalOverflow
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [])

  // Keep the overlay outside page containers that can clip or transform it.
  return createPortal(
    <div className="chunked-user-shell contents">
    <div className={`dialog-backdrop fixed inset-0 z-[100] grid place-items-center overflow-x-hidden overflow-y-auto overscroll-contain p-4 ${rightInset == null ? 'bg-black/40 backdrop-blur-sm' : 'bg-black/25 sm:justify-items-end sm:pr-[var(--dialog-right)]'}`}
      style={rightInset == null ? undefined : { '--dialog-right': `clamp(1rem, ${rightInset}px, 50vw)` }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className={`surface flex max-h-[calc(100dvh-2rem)] min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-[22px] border border-soft p-2 shadow-2xl outline-none [overflow-wrap:anywhere] ${className}`}>
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain rounded-[14px] p-3 sm:p-5">
        {eyebrow && <div className="mono text-[10px] uppercase tracking-[.15em] text-muted">{eyebrow}</div>}
        {titleAside ? <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 id={titleId} className={titleClassName}>{title}</h2>
          {titleAside}
        </div> : <h2 id={titleId} className={titleClassName}>{title}</h2>}
        {children}
        </div>
      </section>
    </div>
    </div>,
    document.body,
  )
}
