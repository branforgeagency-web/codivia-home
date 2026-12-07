import { useId } from 'react'

const INPUT_BASE =
  'w-full border-b-2 bg-transparent py-2 text-sm font-medium text-charcoal placeholder-charcoal/40 transition-colors focus:outline-none disabled:opacity-60'

export default function FormField({ label, error, as: Component = 'input', children, ...inputProps }) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-mono font-bold uppercase tracking-wider text-charcoal/70">
        {label}
      </label>
      <Component
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`${INPUT_BASE} ${
          error ? 'border-red-500/70 focus:border-red-500' : 'border-charcoal/20 focus:border-accent'
        } ${Component === 'select' ? 'cursor-pointer' : ''}`}
        {...inputProps}
      >
        {children}
      </Component>
      {error && (
        <p id={errorId} role="alert" className="text-[11px] font-semibold text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
