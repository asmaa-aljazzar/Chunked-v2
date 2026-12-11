import { useEffect, useState } from 'react'
import Modal from '../../components/ui/Modal'
import Select from '../../components/ui/Select'
import api from '../../api'
import { dayRequestError } from '../day/dayApi'

export default function HabitCoachingDialog({ onClose, onSave }) {
  const [checkIn, setCheckIn] = useState(null)
  const [energy, setEnergy] = useState('')
  const [note, setNote] = useState('')
  const [tip, setTip] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)
  const [attempt, retry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api.get('/api/habits/energy', { signal: controller.signal, timeout: 8000 }).then(({ data }) => {
      setCheckIn(data)
      setEnergy(data.energy ?? '')
      setNote(data.note ?? '')
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(dayRequestError(failure, 'Could not load your check-in.').message)
    })
    return () => controller.abort()
  }, [attempt])

  async function submit(event) {
    event.preventDefault()
    if (busy || !checkIn) return
    const ask = event.nativeEvent.submitter?.value === 'ask'
    setBusy(ask ? 'asking' : 'saving')
    setError(null)
    setTip(null)
    try {
      if (!ask || energy !== (checkIn.energy ?? '') || note.trim() !== (checkIn.note ?? '')) {
        const { data } = await api.put('/api/habits/energy', { energy: energy || null, note: note.trim() || null })
        setCheckIn(data)
      }
      if (ask) {
        const { data } = await api.post('/api/habits/advice', {}, { timeout: 45000 })
        setTip(data.tip)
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

  return <Modal title="Habit check-in" titleClassName="m-0 text-xl font-semibold" className="max-w-md" onClose={() => { if (!busy) onClose() }}>
    <form onSubmit={submit} className="mt-4 space-y-3">
      <label className="block text-xs font-semibold">Energy today
        <Select aria-label="Energy today" value={energy} onChange={(event) => setEnergy(event.target.value)}
          className="mt-2 min-h-10 w-full text-sm" disabled={!checkIn || Boolean(busy)}>
          <option value="">Choose energy (optional)</option><option value="low">Low</option>
          <option value="steady">Steady</option><option value="high">High</option>
        </Select>
      </label>
      <label className="block text-xs font-semibold">Reflection <span className="font-normal text-muted">(optional)</span>
        <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={500}
          disabled={!checkIn || Boolean(busy)} placeholder="What made your routine easier or harder today?"
          className="mt-2 w-full resize-y rounded-lg border border-soft bg-white px-3 py-2 text-sm font-normal" />
      </label>
      <p className="text-xs text-muted">AI uses your goal, habit history, and recent reflection. Saving a check-in can trigger advice if your routine has grown quickly.</p>
      {tip && <p role="status" className="rounded-lg bg-[#eaf0e8] p-3 text-sm">{tip}</p>}
      {error && <p role="alert" className="text-xs text-[#a34f43]">{error}{!checkIn && <button type="button" className="ml-2 underline"
        onClick={() => { setError(null); retry((value) => value + 1) }}>Retry</button>}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="submit" value="save" disabled={!checkIn || Boolean(busy)} className="min-h-9 rounded-lg border border-soft px-3 text-xs disabled:opacity-50">
          {busy === 'saving' ? 'Saving…' : 'Save check-in'}
        </button>
        <button type="submit" value="ask" disabled={!checkIn || Boolean(busy)}
          className="min-h-9 rounded-lg bg-[var(--primary)] px-3 text-xs font-semibold text-white disabled:opacity-50">
          {busy === 'asking' ? 'Getting advice…' : 'Ask AI'}
        </button>
      </div>
    </form>
  </Modal>
}
