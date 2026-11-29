import { useId, useState } from 'react'

export default function PasswordInput({ label, name, autoComplete, error }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const toggleLabel = `${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`

  return (
    <div>
      <label htmlFor={id}>{label}</label>

      <div className="relative">
        <input
          id={id}
          className="chunked-auth__input pr-12!"
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          required
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={toggleLabel}
          title={toggleLabel}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center"
        >
          <svg
            aria-hidden="true"
            className="size-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
            {!visible && <path d="m4 4 16 16" />}
          </svg>
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  )
}