import { useOutletContext } from 'react-router'
import ActivityStreak from './ActivityStreak'

export default function CollapsedSidebarStreak() {
  const { collapsedSidebar, activity, streakPulseKey } = useOutletContext() ?? {}
  if (!collapsedSidebar || !activity) return null

  return <span className="hidden shrink-0 md:inline-flex"><ActivityStreak activity={activity} pulseKey={streakPulseKey} /></span>
}
