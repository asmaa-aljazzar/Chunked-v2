import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router'
import Modal from '../../components/ui/Modal'
import Select from '../../components/ui/Select'
import api from '../../api'
import { dayRequestError } from '../day/dayApi'

function readEnergy(key) {
  try {
    const cached = JSON.parse(sessionStorage.getItem(key))
    if (!cached?.date || !['low', 'steady', 'high'].includes(cached.energy)) return ''
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: cached.timezone, dateStyle: 'short' }).format(new Date())
    return today === cached.date ? cached.energy : ''
  } catch {
    return ''
  }
}

function rememberEnergy(key, { date, energy, timezone }) {
  try { sessionStorage.setItem(key, JSON.stringify({ date, energy, timezone })) } catch { /* Keep the current form usable. */ }
}

export default function HabitCoachingDialog({ onClose, onSave, onEnergyChange, onFreeze, embedded = false }) {
  const userId = useSelector((state) => state.auth.user?.id)
  const navigate = useNavigate()
  const cacheKey = `chunked:energy:${userId}`
  const [checkIn, setCheckIn] = useState(null)
  const [energy, setEnergy] = useState(() => readEnergy(cacheKey))
  const [note, setNote] = useState('')
  const [tip, setTip] = useState(null)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)
  const [attempt, retry] = useState(0)
  const edited = useRef({})
  const readRequest = useRef(null)
  const energySave = useRef(null)
  const [energyPending, setEnergyPending] = useState(false)

  function chooseEnergy(value) {
    readRequest.current?.abort()
    edited.current.energy = true
    setEnergy(value)
    setSaved(false)
    setError(null)
    setEnergyPending(true)
    const previous = energySave.current
    const request = Promise.resolve(previous).catch(() => {}).then(async () => {
      const { data } = await api.put('/api/habits/energy', { energy: value || null }, { timeout: 10000 })
      rememberEnergy(cacheKey, data)
      return data
    })
    energySave.current = request
    onEnergyChange?.(value, request)
    request.then((data) => {
      if (energySave.current !== request) return
      setCheckIn(data)
      if (!edited.current.note) setNote(data.note ?? '')
      setSaved(true)
    }).catch((failure) => {
      if (energySave.current === request) setError(dayRequestError(failure, 'Could not save your energy. Try again.').message)
    }).finally(() => {
      if (energySave.current === request) setEnergyPending(false)
    })
  }

  useEffect(() => {
    const controller = new AbortController()
    readRequest.current = controller
    api.get('/api/habits/energy', { signal: controller.signal, timeout: 8000 }).then(({ data }) => {
      if (controller.signal.aborted) return
      setCheckIn(data)
      if (!edited.current.energy) rememberEnergy(cacheKey, data)
      if (!edited.current.energy) setEnergy(data.energy ?? '')
      if (!edited.current.note) setNote(data.note ?? '')
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(dayRequestError(failure, 'Could not load your check-in.').message)
    })
    return () => controller.abort()
  }, [attempt, cacheKey])

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const ask = event.nativeEvent.submitter?.value === 'ask'
    setBusy(ask ? 'asking' : 'saving')
    setError(null)
    setTip(null)
    setSaved(false)
    try {
      if (ask && energySave.current) await energySave.current
      if (edited.current.note) {
        readRequest.current?.abort()
        const { data } = await api.put('/api/habits/energy', { note: note.trim() || null }, { timeout: 10000 })
        setCheckIn(data)
        setEnergy(data.energy ?? '')
        setNote(data.note ?? '')
        rememberEnergy(cacheKey, data)
        edited.current.note = false
      }
      if (ask) {
        onSave()
        const { data } = await api.post('/api/habits/advice', {}, { timeout: 45000 })
        setTip(data.tip)
      } else if (embedded) {
        setSaved(true)
      } else {
        onSave()
        onClose()
      }
    } catch (failure) {
      setError(failure.response?.data?.message ?? dayRequestError(failure, 'Could not save or get advice. Try again.').message)
    } finally {
      setBusy(null)
    }
  }

  const form = <form onSubmit={submit} className="mt-4 space-y-3">
      <label className="block text-xs font-semibold">Energy today
        <Select aria-label="Energy today" value={energy} onChange={(event) => chooseEnergy(event.target.value)}
          className="mt-2 min-h-10 w-full text-sm" disabled={Boolean(busy)}>
          <option value="">Choose energy (optional)</option><option value="low">Low</option>
          <option value="steady">Steady</option><option value="high">High</option>
        </Select>
      </label>
      <label className="block text-xs font-semibold">Reflection <span className="font-normal text-muted">(optional)</span>
        <textarea value={note} onChange={(event) => { edited.current.note = true; setSaved(false); setNote(event.target.value) }} rows={3} maxLength={500}
          disabled={Boolean(busy)} placeholder="What made your routine easier or harder today?"
          className="mt-2 w-full resize-y rounded-lg border border-soft bg-[var(--theme-surface)] px-3 py-2 text-sm font-normal" />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <p className="m-0 text-xs text-muted">Low energy lets you use an available freeze.</p>
        {energy === 'low' && (embedded || onFreeze) && <button type="button" onClick={embedded ? async () => {
          try {
            await energySave.current
            navigate('/habits')
          } catch {
            // The energy save shows its own retry control.
          }
        } : onFreeze} className="rounded-lg border border-soft bg-[var(--theme-tint)] px-2 py-1 text-xs font-semibold">
          ❄ {embedded ? 'Manage freezes' : 'Freeze today'}
        </button>}
      </div>
      {embedded && checkIn?.energy_days > 0 && <p className="text-sm text-muted">
        Average energy over {checkIn.energy_days} {checkIn.energy_days === 1 ? 'check-in' : 'check-ins'} · {checkIn.energy_average}/3
      </p>}
      {tip && <p role="status" className="rounded-lg bg-[var(--theme-tint)] p-3 text-sm">{tip}</p>}
      {energyPending ? <p role="status" className="text-xs text-muted">Saving energy…</p>
        : saved && <p role="status" className="text-sm text-muted">Check-in saved.</p>}
      {error && <p role="alert" className="text-xs text-[var(--theme-danger)]">{error}{(edited.current.energy || !checkIn) && <button type="button" className="ml-2 underline"
        onClick={() => { if (edited.current.energy) chooseEnergy(energy); else { setError(null); retry((value) => value + 1) } }}>Retry</button>}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="submit" value="save" disabled={!edited.current.note || energyPending || Boolean(busy)} className="min-h-9 rounded-lg border border-soft px-3 text-xs disabled:opacity-50">
          {busy === 'saving' ? 'Saving…' : 'Save reflection'}
        </button>
        {!embedded && <button type="submit" value="ask" disabled={Boolean(busy)}
          className="min-h-9 rounded-lg bg-[var(--primary)] px-3 text-xs font-semibold text-[var(--theme-on-primary)] disabled:opacity-50">
          {busy === 'asking' ? 'Getting advice…' : 'Ask AI'}
        </button>}
      </div>
    </form>
  return embedded ? form : <Modal title="Habit check-in" titleClassName="m-0 text-xl font-semibold" className="max-w-md" onClose={() => { if (!busy) onClose() }}>
    {form}
  </Modal>
}
