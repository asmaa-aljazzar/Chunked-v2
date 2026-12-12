import useLoopedTyping from '../hooks/useLoopedTyping'

const message = 'The plan can change as you do.'

export default function DayReminder() {
  const reminder = useLoopedTyping(message)
  return <p className="m-0 inline-grid min-w-0 max-w-full text-xs leading-5 text-muted">
    <span className="sr-only">{message}</span>
    <span aria-hidden="true" className="invisible [grid-area:1/1]">{message} |</span>
    <span aria-hidden="true" className="[grid-area:1/1]">{reminder}<span className="ml-0.5 inline-block text-[var(--primary)] motion-safe:animate-pulse motion-reduce:hidden">|</span></span>
  </p>
}
