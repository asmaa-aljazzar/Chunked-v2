import { useState } from 'react'
import { useDispatch } from 'react-redux'
import Modal from '../../components/ui/Modal'
import api from '../../api'
import { dayRequestError } from '../day/dayApi'
import { setHabitIntention } from './habitsSlice'

export default function HabitIntentionDialog({ intention, onClose }) {
  const dispatch = useDispatch()
  const [draft, setDraft] = useState(intention ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      const { data } = await api.put('/api/habits/intention', { intention: draft.trim() || null })
      dispatch(setHabitIntention(data.intention))
      onClose()
    } catch (failure) {
      setError(dayRequestError(failure, 'Could not save your habit goal. Try again.').message)
    } finally {
      setSaving(false)
    }
  }

  return <Modal title="Habit goal" titleClassName="m-0 text-xl font-semibold" className="max-w-md"
    onClose={() => { if (!saving) onClose() }}>
    <form onSubmit={submit} className="mt-4 space-y-3">
      <label className="block text-xs font-semibold">What do you want your habits to help you become?
        <textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={240} rows={3}
          placeholder="I want to become someone who wakes up early so I have quiet time to study."
          className="mt-2 w-full resize-y rounded-lg border border-soft bg-white px-3 py-2 text-sm font-normal" />
      </label>
      {error && <p role="alert" className="text-xs text-[#a34f43]">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={saving} className="min-h-9 rounded-lg px-3 text-xs text-muted">Cancel</button>
        <button type="submit" disabled={saving} className="min-h-9 rounded-lg bg-[var(--primary)] px-3 text-xs font-semibold text-white disabled:opacity-50">
          {saving ? 'Saving…' : 'Save goal'}
        </button>
      </div>
    </form>
  </Modal>
}
