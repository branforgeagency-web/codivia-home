import { useId } from 'react'

const INPUT_BASE =
  'w-full rounded-2xl border bg-bone/[0.04] px-4 py-3 text-[15px] text-bone placeholder-bone/25 transition-colors focus:bg-bone/[0.07] focus:outline-none disabled:opacity-60'

// Dark text field. `trailing` sits inside the field on the right (e.g. the password Show button).
export default function FormField({ label, error, as: Component = 'input', trailing, children, ...inputProps }) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-mono text-[11px] uppercase tracking-[0.2em] text-bone/55">
        {label}
      </label>
      <div className="relative">
        <Component
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`${INPUT_BASE} ${error ? 'border-red-400/60 focus:border-red-400' : 'border-bone/15 focus:border-accent'} ${
            trailing ? 'pr-16' : ''
          } ${Component === 'select' ? 'cursor-pointer' : ''}`}
          {...inputProps}
        >
          {children}
        </Component>
        {trailing}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
