import { useState } from 'react'
import { createPortal } from 'react-dom'

export default function NavigationGrip({ position, onDock }) {
  const [drag, setDrag] = useState(null)
  const toTop = position === 'sidebar'
  const destination = toTop ? 'top bar' : 'sidebar'
  const next = toTop ? 'top' : 'sidebar'
  const dropTarget = ({ x, y }) => toTop
    ? y >= 0 && y <= 96 && x >= 248 && x < window.innerWidth
    : x >= 0 && x <= 248 && y >= 96 && y < window.innerHeight
  const moving = drag && Math.hypot(drag.x - drag.startX, drag.y - drag.startY) > 8

  function dock() {
    onDock(next)
    requestAnimationFrame(() => document.querySelector('[data-navigation-grip]')?.focus())
  }

  return <>
    <button type="button" data-navigation-grip aria-label={`Move navigation to ${destination}`} title={`Drag or click to move to ${destination}`}
      className={`grid size-9 shrink-0 touch-none place-items-center rounded-lg text-current hover:bg-current/10 ${moving ? 'cursor-grabbing!' : 'cursor-grab!'}`}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        setDrag({ startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY })
      }}
      onPointerMove={(event) => {
        const { clientX: x, clientY: y } = event
        setDrag((item) => item ? { ...item, x, y } : item)
      }}
      onPointerUp={(event) => {
        if (!drag) return
        const point = { x: event.clientX, y: event.clientY }
        const moved = Math.hypot(point.x - drag.startX, point.y - drag.startY) > 8
        setDrag(null)
        if (!moved || dropTarget(point)) dock()
      }}
      onLostPointerCapture={() => setDrag(null)}
      onKeyDown={(event) => {
        if (drag && event.key === 'Escape') setDrag(null)
        if (event.key === (toTop ? 'ArrowUp' : 'ArrowLeft')) {
          event.preventDefault()
          dock()
        }
      }}
      onClick={(event) => { if (event.detail === 0) dock() }}>
      <span aria-hidden="true" className="text-lg font-bold tracking-wider">::</span>
    </button>
    {moving && createPortal(<div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      <div className={`absolute grid place-items-center border-2 border-dashed border-[#3f6e5d] text-sm font-semibold text-[#253a30] ${toTop ? 'inset-x-0 top-0 ml-[248px] h-24' : 'bottom-0 left-0 top-24 w-[248px]'} ${dropTarget(drag) ? 'bg-[#c5d9c8]/90' : 'bg-[#f6f5eb]/90'}`}>
        Drop to move to the {destination}
      </div>
      <div className="absolute left-0 top-0 flex items-center gap-2 rounded-lg bg-[#263f33] px-3 py-2 text-xs font-medium text-[#f1efe4] shadow-lg"
        style={{ transform: `translate(${drag.x + 10}px, ${drag.y + 10}px)` }}><span>::</span> Chunked navigation</div>
    </div>, document.body)}
  </>
}
