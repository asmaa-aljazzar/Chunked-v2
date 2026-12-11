import { useState } from 'react'

// Shared by cards that display a growing list. Clamp the page after deletions.
export default function usePagination(items, pageSize = 5) {
  const [requestedPage, setRequestedPage] = useState(1)
  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const page = Math.min(requestedPage, totalPages)
  const offset = (page - 1) * pageSize

  function onPageChange(nextPage) {
    setRequestedPage(Math.max(1, Math.min(nextPage, totalPages)))
  }

  return {
    items: items.slice(offset, offset + pageSize),
    controls: { page, pageSize, totalItems, totalPages, onPageChange },
  }
}
