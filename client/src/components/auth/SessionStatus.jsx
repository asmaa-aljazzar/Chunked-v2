import { useDispatch } from 'react-redux'
import { fetchCurrentUser } from '../../features/auth/authSlice'
import Skeleton from '../ui/Skeleton'
import Wordmark from '../user/Wordmark'

export default function SessionStatus({ failed = false }) {
  const dispatch = useDispatch()

  return (
    <main className="chunked-user-shell grid min-h-dvh place-items-center px-5 py-8">
      <section className="w-full max-w-sm rounded-3xl border border-[#deddd0] bg-[#fffefb] p-7 text-left shadow-sm">
        <Wordmark />
        {failed ? <>
          <h1 className="mb-0 mt-6 text-3xl font-normal text-[#253a30]">Let’s reconnect.</h1>
          <p role="alert" className="mt-3 text-sm text-muted">We couldn’t connect to your account.</p>
          <button type="button" onClick={() => dispatch(fetchCurrentUser())} className="mt-5 min-h-11 rounded-xl bg-[#3f6e5d] px-5 text-sm font-semibold text-white">Try again</button>
        </> : <div role="status" className="mt-6 space-y-3">
          <span className="sr-only">Opening your space</span>
          <Skeleton className="h-6 w-36" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-3/4" />
        </div>}
      </section>
    </main>
  )
}
