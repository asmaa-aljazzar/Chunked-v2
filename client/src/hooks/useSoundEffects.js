import { useEffect, useRef, useState } from 'react'

const files = import.meta.glob('../assets/sounds/*.{mp3,ogg,wav}', { eager: true, query: '?url', import: 'default' })
const storageKey = 'chunked:sounds-muted'
const completionCues = ['habit-hey', 'habit-victory', 'day-complete']

function cueSource(cue) {
  return files[`../assets/sounds/${cue}.mp3`] ?? files[`../assets/sounds/${cue}.ogg`] ?? files[`../assets/sounds/${cue}.wav`]
}

function readMuted() {
  try {
    return localStorage.getItem(storageKey) === 'true'
  } catch {
    return false
  }
}

export default function useSoundEffects() {
  const [muted, setMuted] = useState(readMuted)
  const mutedRef = useRef(muted)
  const playing = useRef(null)
  const prepared = useRef(new Map())

  useEffect(() => {
    const clips = new Map()
    for (const cue of completionCues) {
      const source = cueSource(cue)
      if (!source) continue
      const audio = new Audio(source)
      audio.preload = 'auto'
      clips.set(cue, audio)
    }
    prepared.current = clips
    return () => {
      playing.current?.pause()
      clips.clear()
    }
  }, [])

  function toggleSound() {
    const next = !mutedRef.current
    mutedRef.current = next
    setMuted(next)
    if (next) playing.current?.pause()
    try {
      localStorage.setItem(storageKey, String(next))
    } catch {
      // The current session can still mute audio without storage.
    }
  }

  function playSound(cue) {
    if (mutedRef.current) return
    const source = cueSource(cue)
    if (!source) return
    playing.current?.pause()
    const audio = prepared.current.get(cue) ?? new Audio(source)
    playing.current = audio
    audio.currentTime = 0
    audio.volume = cue === 'habit-hey' ? 0.27 : cue === 'habit-victory' ? 0.38 : 0.5
    audio.play().catch(() => {})
  }

  return { muted, toggleSound, playSound }
}
