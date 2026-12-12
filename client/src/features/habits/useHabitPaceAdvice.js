import { useEffect, useMemo, useRef, useState } from 'react'
import api from '../../api'

export default function useHabitPaceAdvice(userId, today, enabled) {
  const attempted = useRef(null)
  const [advice, setAdvice] = useState(null)
  const key = userId && today ? `chunked:habit-pace:${userId}` : null
  const cached = useMemo(() => {
    if (!enabled || !key) return null
    try {
      const value = JSON.parse(localStorage.getItem(key))
      return value?.date === today ? value : null
    } catch { return null }
  }, [enabled, key, today])

  useEffect(() => {
    if (!enabled || !key || attempted.current === today) return
    attempted.current = today
    if (cached?.date === today) return
    try {
      localStorage.setItem(key, JSON.stringify({ date: today }))
    } catch { /* The in-memory guard still prevents repeat requests on this page. */ }
    api.post('/api/habits/advice', {}, { timeout: 45000 }).then(({ data }) => {
      const result = { date: today, key, tip: data.tip }
      setAdvice(result)
      try { localStorage.setItem(key, JSON.stringify(result)) } catch { /* The current visit still shows the tip. */ }
    }).catch(() => {})
  }, [cached, enabled, key, today])

  if (!enabled) return null
  if (advice?.key === key && advice?.date === today) return advice.tip
  return cached?.date === today ? cached.tip : null
}
