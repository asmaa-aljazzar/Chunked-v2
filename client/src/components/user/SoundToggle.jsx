import Icon from '../ui/Icon'

export default function SoundToggle({ muted, onToggle, compact = false, dark = false }) {
  const label = muted ? 'Unmute sounds' : 'Mute sounds'
  return <button type="button" aria-label={label} title={label} onClick={onToggle}
    className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg px-2 text-xs font-medium ${dark ? 'text-white/80 hover:bg-white/10' : 'text-[var(--theme-ink)] hover:bg-current/5'}`}>
    <Icon name={muted ? 'soundOff' : 'sound'} size={17} />
    {!compact && <span>Sounds {muted ? 'off' : 'on'}</span>}
  </button>
}
