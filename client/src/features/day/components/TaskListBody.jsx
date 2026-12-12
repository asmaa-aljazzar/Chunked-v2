import { useLayoutEffect, useRef, useState } from 'react'
import Pagination from '../../../components/ui/Pagination'
import TaskListSkeleton from './TaskListSkeleton'
import './TaskListBody.css'

export default function TaskListBody({ children, controls, label, loading, scrollable = false, highlightNext = false }) {
  const scrollRef = useRef(null)
  const contentRef = useRef(null)
  const [hasMoreBelow, setHasMoreBelow] = useState(false)

  useLayoutEffect(() => {
    if (!scrollable || loading) return
    const viewport = scrollRef.current
    function updateFade() {
      setHasMoreBelow(viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight > 1)
    }
    const observer = new ResizeObserver(updateFade)
    observer.observe(viewport)
    observer.observe(contentRef.current)
    viewport.addEventListener('scroll', updateFade, { passive: true })
    updateFade()
    return () => {
      observer.disconnect()
      viewport.removeEventListener('scroll', updateFade)
    }
  }, [scrollable, loading, controls.page])

  function changePage(page) {
    controls.onPageChange(page)
    scrollRef.current?.scrollTo({ top: 0 })
  }

  return <>
    <div className="task-list-viewport relative h-[12rem] shrink-0 [--task-row-height:4rem]">
      <div ref={scrollRef} tabIndex={scrollable ? 0 : undefined} role="region" aria-label={label}
        className={`h-full ${scrollable ? 'overflow-x-hidden overflow-y-auto overscroll-y-contain' : 'overflow-hidden'}`}>
        <div ref={contentRef}>{loading ? <TaskListSkeleton rows={3} /> : children}</div>
      </div>
      {scrollable && !loading && hasMoreBelow && <div aria-hidden="true" className="task-list-fade pointer-events-none absolute bottom-0 start-0 end-2 z-10 h-2" />}
    </div>
    <div className="h-[4rem] shrink-0"><Pagination {...controls} onPageChange={changePage} label={label} highlightNext={highlightNext} /></div>
  </>

}
