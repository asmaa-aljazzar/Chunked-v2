import Skeleton from './Skeleton'

export default function PageLoading({ label = 'Loading page', compact = false }) {
  if (compact) return <div role="status" aria-busy="true" className="space-y-3 p-4">
    <span className="sr-only">{label}</span>
    <Skeleton className="h-5 w-40" />
    <Skeleton className="h-10 w-full rounded-xl" />
  </div>

  return <section role="status" aria-busy="true" aria-label={label} className="mx-auto max-w-[1070px] px-5 pb-12 pt-8 sm:px-8 sm:pt-10">
    <span className="sr-only">{label}</span>
    <Skeleton className="mb-5 h-8 w-48" />
    <div className="grid gap-3 sm:grid-cols-2">
      {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-36 rounded-2xl" />)}
    </div>
  </section>
}
