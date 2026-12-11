import { useId } from 'react'
import './Logo.css'

export default function Logo({ size = 48, className = '', title = 'Chunked', onDarkSurface = false }) {
  const titleId = useId()

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`chunked-logo ${onDarkSurface ? 'chunked-logo--on-dark' : ''} ${className}`.trim()}
      role="img"
      aria-labelledby={titleId}
      focusable="false"
    >
      <title id={titleId}>{title}</title>
      <g fill="none" strokeWidth="12" strokeLinecap="round">
        <circle
          className="chunked-logo__chunk chunked-logo__chunk--top"
          cx="50" cy="50" r="34" pathLength="360"
          strokeDasharray="80 280" transform="rotate(230 50 50)"
        />
        <circle
          className="chunked-logo__chunk chunked-logo__chunk--left"
          cx="50" cy="50" r="34" pathLength="360"
          strokeDasharray="50 310" transform="rotate(155 50 50)"
        />
        <circle
          className="chunked-logo__chunk chunked-logo__chunk--bottom"
          cx="50" cy="50" r="34" pathLength="360"
          strokeDasharray="80 280" transform="rotate(50 50 50)"
        />
      </g>
    </svg>
  )
}
