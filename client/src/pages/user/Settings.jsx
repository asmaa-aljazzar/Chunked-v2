import { useOutletContext } from 'react-router'
import SoundToggle from '../../components/user/SoundToggle'

export default function Settings() {
  const { muted, toggleSound, navPosition, setNavPosition } = useOutletContext()
  return <div className="mx-auto max-w-[1070px] px-5 py-8 sm:px-8">
    <h1 className="text-xl font-semibold">Settings</h1>
    <div className="surface mt-4 max-w-md divide-y divide-[#deddd0] rounded-xl border border-soft px-4">
      <section className="flex flex-wrap items-center justify-between gap-3 py-3">
        <h2 className="text-sm font-semibold">Sounds</h2>
        <SoundToggle muted={muted} onToggle={toggleSound} />
      </section>
      <section className="flex flex-wrap items-center justify-between gap-3 py-3">
        <h2 className="text-sm font-semibold">Navigation</h2>
        <div className="flex gap-1 rounded-lg border border-soft p-1">
          {Object.entries({ sidebar: 'Sidebar', top: 'Top bar' }).map(([position, label]) =>
            <button key={position} type="button" aria-pressed={navPosition === position} onClick={() => setNavPosition(position)}
              className={`rounded-md px-2 py-1.5 text-xs ${navPosition === position ? 'bg-[#eaf0e8] font-semibold text-[#345a47]' : 'hover:bg-current/5'}`}>{label}</button>
          )}
        </div>
      </section>
    </div>
  </div>
}
