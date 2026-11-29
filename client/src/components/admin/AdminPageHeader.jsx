export default function AdminPageHeader({ title, children }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="m-0! font-serif! text-3xl! text-inherit! sm:text-5xl!">
        {title}
      </h1>
      {children}
    </header>
  )
}
