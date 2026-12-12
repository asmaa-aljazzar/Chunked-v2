import { useEffect, useRef, useState } from 'react'

const files = import.meta.glob('../assets/sounds/*.{mp3,ogg,wav}', { eager: true, query: '?url', import: 'default' })
const storageKey = 'chunked:sounds-muted'
const preferencesStorageKey = 'chunked:sound-preferences'
const completionCues = {
  'habit-victory': 0.38,
  'habit-paper': 0.12,
  'habit-fans': 0.34,
  'day-complete': 0.5,
  'task-complete': 0.2,
  'page-turn': 0.14,
}
const preferenceDefaults = {
  taskCompletion: true,
  habitCelebrations: true,
  goalDayCelebrations: true,
  victoryInstrument: true,
  pageNavigation: true,
}
const cuePreferences = {
  'habit-paper': 'taskCompletion',
  'habit-victory': 'habitCelebrations',
  'habit-fans': 'habitCelebrations',
  'day-complete': 'goalDayCelebrations',
  'task-complete': 'taskCompletion',
  'page-turn': 'pageNavigation',
}

function cueSource(cue) {
  if (cue === 'task-complete') return files['../assets/sounds/success-vibraphone-triad.mp3']
  return files[`../assets/sounds/${cue}.mp3`] ?? files[`../assets/sounds/${cue}.ogg`] ?? files[`../assets/sounds/${cue}.wav`]
}

function readMuted() {
  try {
    return localStorage.getItem(storageKey) === 'true'
  } catch {
    return false
  }
}

function readSoundPreferences() {
  try {
    const stored = JSON.parse(localStorage.getItem(preferencesStorageKey) ?? '{}')
    return Object.fromEntries(Object.entries(preferenceDefaults).map(([key, fallback]) => [
      key,
      typeof stored?.[key] === 'boolean' ? stored[key] : fallback,
    ]))
  } catch {
    return preferenceDefaults
  }
}

export default function useSoundEffects() {
  const [muted, setMuted] = useState(readMuted)
  const [soundPreferences, setSoundPreferences] = useState(readSoundPreferences)
  const mutedRef = useRef(muted)
  const soundPreferencesRef = useRef(soundPreferences)
  const playing = useRef(null)
  const playingCategory = useRef(null)
  const prepared = useRef(new Map())
  const instrument = useRef(null)

  useEffect(() => {
    const clips = new Map()
    for (const cue of Object.keys(completionCues)) {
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
    if (next) {
      playing.current?.pause()
      playingCategory.current = null
    }
    try {
      localStorage.setItem(storageKey, String(next))
    } catch {
      // The current session can still mute audio without storage.
    }
  }

  function setSoundPreference(name, enabled) {
    if (!Object.hasOwn(preferenceDefaults, name)) throw new Error(`Unknown sound preference: ${name}`)
    const next = { ...soundPreferencesRef.current, [name]: enabled === true }
    soundPreferencesRef.current = next
    setSoundPreferences(next)
    try {
      localStorage.setItem(preferencesStorageKey, JSON.stringify(next))
    } catch {
      // Preferences still apply for the current session.
    }
    if (!next[name] && playingCategory.current === name) {
      playing.current?.pause()
      playingCategory.current = null
    }
  }

  function playSound(cue) {
    if (mutedRef.current) return
    const category = cuePreferences[cue]
    if (category && !soundPreferencesRef.current[category]) return
    const source = cueSource(cue)
    if (!source) return
    playing.current?.pause()
    const audio = prepared.current.get(cue) ?? new Audio(source)
    playing.current = audio
    playingCategory.current = category
    audio.currentTime = 0
    audio.volume = completionCues[cue] ?? 0.5
    audio.play().catch(() => {})
  }

  function playVictory() {
    if (mutedRef.current || !soundPreferencesRef.current.victoryInstrument || typeof window.AudioContext !== 'function') return
    const context = instrument.current ?? new window.AudioContext()
    instrument.current = context
    const master = context.createGain()
    master.gain.value = 0.16
    master.connect(context.destination)
    const start = context.currentTime + 0.02
    const notes = [523.25, 659.25, 783.99, 1046.5]

    notes.forEach((frequency, index) => {
      const at = start + index * 0.11
      const oscillator = context.createOscillator()
      const filter = context.createBiquadFilter()
      const envelope = context.createGain()
      oscillator.type = 'sawtooth'
      oscillator.frequency.value = frequency
      filter.type = 'lowpass'
      filter.frequency.value = 1450
      envelope.gain.setValueAtTime(0, at)
      envelope.gain.linearRampToValueAtTime(0.42, at + 0.025)
      envelope.gain.exponentialRampToValueAtTime(0.001, at + 0.34)
      oscillator.connect(filter)
      filter.connect(envelope)
      envelope.connect(master)
      oscillator.start(at)
      oscillator.stop(at + 0.36)
    })

    context.resume().catch(() => {})
    window.setTimeout(() => master.disconnect(), 900)
  }

  return { muted, toggleSound, soundPreferences, setSoundPreference, playSound, playVictory }
}
