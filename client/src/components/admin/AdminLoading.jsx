export default function AdminLoading({ label }) {
  return (
    <div role="status" className="grid gap-3 py-3">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="h-8 w-36 rounded-lg bg-current/10" />
      <div aria-hidden="true" className="h-10 rounded-lg bg-current/5" />
      <div aria-hidden="true" className="h-10 rounded-lg bg-current/5" />
    </div>
  )
}
