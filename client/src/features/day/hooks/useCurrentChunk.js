import { useEffect, useState } from 'react'
import { chunkAtTime } from '../chunkTimes'
import { localDateKey, shiftedDate } from '../dayData'

export default function useCurrentChunk(chunks) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let timer
    function tick() {
      clearTimeout(timer)
      setNow(new Date())
      timer = setTimeout(tick, 60000 - Date.now() % 60000)
    }
    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') tick()
    }
    timer = setTimeout(tick, 60000 - Date.now() % 60000)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [])

  const today = localDateKey(now)
  const { currentChunk, previousChunk, dayOffset } = chunkAtTime(chunks, now.getHours() * 60 + now.getMinutes())
  return { currentChunk, previousChunk, previousDate: shiftedDate(today, dayOffset), today, now }
}
