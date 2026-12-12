import { Link } from 'react-router'
import Logo from '../ui/Logo'

export default function Wordmark({ onDarkSurface = false, size = 40 }) {
  return (
    <Link to="/day" aria-label="Chunked, Day" className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap no-underline ${onDarkSurface ? 'text-[var(--theme-background)]' : 'text-[var(--theme-text)]'}`}>
      <Logo size={size} onDarkSurface={onDarkSurface} />
      <span className="whitespace-nowrap text-[19px] font-semibold tracking-[-.055em]">chunked<span className="text-[var(--theme-accent)]">.</span></span>
    </Link>
  )
}
