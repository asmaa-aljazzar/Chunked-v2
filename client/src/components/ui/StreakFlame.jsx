import './StreakFlame.css'

export default function StreakFlame({ size = 21, pulseKey }) {
  return <span key={pulseKey ?? 'idle'} className={`streak-flame-wrap ${pulseKey ? 'streak-flame-burst' : ''}`}>
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="streak-flame shrink-0">
    <path className="streak-flame-outer" fill="#F97316" d="M12 23c-4.8 0-8-3.2-8-7.6 0-2.7 1.5-5.6 3.7-7.5-.1 2.2.8 3.1 1.3 3.5C11.4 8.7 12.8 5 12.6 1c4.4 3.5 7.4 8 7.4 14.4 0 4.4-3.2 7.6-8 7.6Z" />
    <path className="streak-flame-inner" fill="#FBBF24" d="M12 22.7c-2.6 0-4.1-1.7-4.1-3.9 0-1.8.9-3.2 2.3-4.5.1 1 .6 1.5 1 1.8 1.2-1.3 2.1-3.2 2-5 2.1 1.8 3.4 4.4 3.4 7.3 0 2.4-1.9 4.3-4.6 4.3Z" />
    </svg>
  </span>
}
