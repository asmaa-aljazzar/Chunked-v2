import { useId } from 'react'

export default function TextField({ label, id, value = '', onChange, hint, error, maxLength, className = '', ...inputProps }) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const helperId = `${inputId}-help`
  const count = value.length

  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={inputId} className="block text-xs font-semibold text-[#46564b]">{label}</label>
      <input
        {...inputProps}
        id={inputId}
        value={value}
        onChange={onChange}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        aria-describedby={hint || error ? helperId : undefined}
        className="mt-2 min-h-11 w-full rounded-xl border border-soft bg-white px-3 text-sm font-normal text-[#253a30] outline-none focus:border-[#7b9480] aria-invalid:border-[#a34f43]"
      />
      <div className="mt-2 flex items-start justify-between gap-3 text-[11px] leading-4">
        <p id={helperId} className={error ? 'min-w-0 text-[#a34f43]' : 'min-w-0 text-muted'}>{error || hint}</p>
        {maxLength != null && <span className={`shrink-0 tabular-nums ${count >= maxLength ? 'font-medium text-[#a34f43]' : 'text-muted'}`} aria-label={`${count} of ${maxLength} characters`}>{count}/{maxLength}</span>}
      </div>
    </div>
  )
}
