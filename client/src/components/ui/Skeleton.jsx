export default function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`rounded-lg bg-[#b9c5b8]/25 motion-safe:animate-pulse ${className}`} />
}
