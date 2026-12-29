import { useState } from 'react'
import { FaArrowRight } from 'react-icons/fa'
import { VERIFY_MODES } from './verifyModes.js'

function Field({ field, value, error, onChange }) {
  const id = `verify-${field.name}`
  const note = error || field.hint
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-charcoal">
        {field.label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={field.placeholder}
        maxLength={100}
        autoComplete="off"
        autoCapitalize={field.isCode ? 'characters' : 'words'}
        spellCheck="false"
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        className={`mt-2 w-full rounded-xl border bg-white px-4 py-3.5 text-base text-charcoal placeholder:text-charcoal/40 ${
          field.isCode ? 'font-mono uppercase placeholder:normal-case' : ''
        } ${error ? 'border-red-600' : 'border-charcoal/25 hover:border-charcoal/50'}`}
      />
      {note && (
        <p id={`${id}-note`} className={`mt-2 text-[13px] ${error ? 'text-red-700' : 'text-charcoal/60'}`}>
          {note}
        </p>
      )}
    </div>
  )
}

export default function VerifyForm({ isPending, onSubmit, onEdit }) {
  const [modeId, setModeId] = useState(VERIFY_MODES[0].id)
  const [values, setValues] = useState({})
  const [errors, setErrors] = useState({})
  const mode = VERIFY_MODES.find((item) => item.id === modeId)

  const changeMode = (id) => {
    setModeId(id)
    setErrors({})
    onEdit()
  }

  const changeValue = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    onEdit()
  }

  const submit = (event) => {
    event.preventDefault()
    if (isPending) return
    const details = {}
    const found = {}
    mode.fields.forEach((field) => {
      details[field.name] = field.clean(values[field.name] || '')
      const error = field.check(details[field.name])
      if (error) found[field.name] = error
    })
    setErrors(found)
    const firstInvalid = mode.fields.find((field) => found[field.name])
    if (firstInvalid) {
      document.getElementById(`verify-${firstInvalid.name}`)?.focus()
      return
    }
    onSubmit(mode, details)
  }

  return (
    <form onSubmit={submit} noValidate>
      <fieldset>
        <legend className="text-xl font-semibold tracking-tight text-charcoal">Look up by</legend>
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-charcoal/[0.07] p-1">
          {VERIFY_MODES.map((item) => (
            <label
              key={item.id}
              className={`flex cursor-pointer items-center justify-center rounded-lg px-2 py-2.5 text-center text-[13px] font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent sm:text-sm ${
                item.id === modeId ? 'bg-white text-charcoal shadow-sm' : 'text-charcoal/65 hover:text-charcoal'
              }`}
            >
              <input
                type="radio"
                name="verify-mode"
                value={item.id}
                checked={item.id === modeId}
                onChange={() => changeMode(item.id)}
                className="sr-only"
              />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-7 space-y-5">
        {mode.fields.map((field) => (
          <Field
            key={field.name}
            field={field}
            value={values[field.name] || ''}
            error={errors[field.name]}
            onChange={(value) => changeValue(field.name, value)}
          />
        ))}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="group mt-7 flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-charcoal py-4 text-base font-semibold text-bone transition-colors hover:bg-accent hover:text-charcoal disabled:cursor-wait disabled:opacity-60"
      >
        {isPending ? 'Checking…' : 'Verify certificate'}
        {!isPending && <FaArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />}
      </button>
    </form>
  )
}
