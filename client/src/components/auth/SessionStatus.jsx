import { useDispatch } from 'react-redux'
import { fetchCurrentUser } from '../../features/auth/authSlice'
import Skeleton from '../ui/Skeleton'
import Wordmark from '../user/Wordmark'

export default function SessionStatus({ failed = false, embedded = false, label = 'Opening your space' }) {
  const dispatch = useDispatch()
  const Wrapper = embedded ? 'div' : 'main'

  return (
    <Wrapper className={`grid place-items-center px-5 py-8 ${embedded ? 'min-h-[50dvh]' : 'chunked-user-shell min-h-dvh'}`}>
      <section className="surface w-full max-w-sm rounded-3xl border border-soft p-7 text-left shadow-sm">
        <Wordmark />
        {failed ? <>
          <h1 className="mb-0 mt-6 text-3xl font-normal text-[var(--theme-text,#253a30)]">Let’s reconnect.</h1>
          <p role="alert" className="mt-3 text-sm text-muted">We couldn’t connect to your account.</p>
          <button type="button" onClick={() => dispatch(fetchCurrentUser())} className="mt-5 min-h-11 rounded-xl bg-[var(--primary,#3f6e5d)] px-5 text-sm font-semibold text-[var(--theme-on-primary,#fff)]">Try again</button>
        </> : <div role="status" className="mt-6 space-y-3">
          <span className="sr-only">{label}</span>
          <Skeleton className="h-6 w-36" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-3/4" />
        </div>}
      </section>
    </Wrapper>
  )
}
