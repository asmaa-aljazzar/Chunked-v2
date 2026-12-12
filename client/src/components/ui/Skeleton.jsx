export default function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`rounded-lg bg-[var(--theme-track,#dfe4da)] motion-safe:animate-pulse ${className}`} />
}
