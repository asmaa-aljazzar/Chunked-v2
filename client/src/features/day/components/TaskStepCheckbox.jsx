import Icon from '../../../components/ui/Icon'

export default function TaskStepCheckbox(props) {
  return <span className="relative mt-0.5 inline-grid size-[19px] shrink-0 place-items-center">
    <input {...props} type="checkbox"
      className="peer m-0 size-full cursor-pointer appearance-none rounded-full border border-[var(--primary)] bg-transparent checked:bg-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] disabled:cursor-default" />
    <span aria-hidden="true" className="pointer-events-none absolute hidden text-[var(--theme-on-primary)] peer-checked:grid">
      <Icon name="check" size={12} strokeWidth={2.5} />
    </span>
  </span>
}
