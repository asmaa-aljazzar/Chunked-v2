import SproutMascot from '../../components/user/SproutMascot'
import CollapsedSidebarStreak from '../../components/user/CollapsedSidebarStreak'
import HabitCoachingDialog from '../../features/habits/HabitCoachingDialog'

export default function Reflections() {
  return <div className="mx-auto max-w-3xl px-5 pb-16 pt-8 sm:px-8 sm:pt-10">
    <header className="mb-5 flex flex-wrap items-center gap-3">
      <h1 className="m-0 text-2xl font-semibold tracking-tight">Reflections</h1>
      <CollapsedSidebarStreak />
      <SproutMascot />
    </header>
    <section className="rounded-2xl border border-soft bg-current/[0.02] p-5">
      <HabitCoachingDialog embedded />
    </section>
  </div>
}
