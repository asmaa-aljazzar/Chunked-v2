import { Link } from 'react-router'
import Logo from '../ui/Logo'

export default function Wordmark({ onDarkSurface = false, size = 40 }) {
  return (
    <Link to="/day" aria-label="Chunked, Day" className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap no-underline ${onDarkSurface ? 'text-[#f1efe4]' : 'text-[#253a30]'}`}>
      <Logo size={size} onDarkSurface={onDarkSurface} />
      <span className="whitespace-nowrap text-[19px] font-semibold tracking-[-.055em]">chunked<span className="text-[#d9a38f]">.</span></span>
    </Link>
  )
}
