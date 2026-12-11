import { useRef } from 'react'
import Pagination from '../../../components/ui/Pagination'
import TaskListSkeleton from './TaskListSkeleton'
import './TaskListBody.css'

export default function TaskListBody({ children, controls, label, loading, scrollable = false, highlightNext = false, blur = true }) {
  const scrollRef = useRef(null)
  function changePage(page) {
    controls.onPageChange(page)
    scrollRef.current?.scrollTo({ top: 0 })
  }

  if (!scrollable || !blur) return <>
    <div ref={scrollRef} tabIndex={scrollable ? 0 : undefined} className={`h-[12rem] shrink-0 [--task-row-height:4rem] ${scrollable ? 'overflow-x-hidden overflow-y-auto overscroll-auto' : 'overflow-hidden'}`} role="region" aria-label={label}>
      {loading ? <TaskListSkeleton rows={3} /> : children}
    </div>
    <div className="h-[4rem] shrink-0"><Pagination {...controls} onPageChange={changePage} label={label} highlightNext={highlightNext} /></div>
  </>

  return <div className="relative h-[16rem] shrink-0 [--task-row-height:4rem]">
    <div ref={scrollRef} tabIndex={0} role="region" aria-label={label} className="task-list-scroll absolute inset-0 scroll-pb-[4rem] overflow-x-hidden overflow-y-auto overscroll-auto">
      <div className="pb-[4rem]">{loading ? <TaskListSkeleton rows={3} /> : children}</div>
    </div>
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[4rem] bg-[#fffefb]/15 backdrop-blur-[6px]" />
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[4rem] [&>nav]:pointer-events-auto"><Pagination {...controls} onPageChange={changePage} label={label} highlightNext={highlightNext} /></div>
  </div>
}
