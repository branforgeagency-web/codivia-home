import { useState } from 'react'
import FormField from './FormField.jsx'

export default function PasswordField(props) {
  const [visible, setVisible] = useState(false)

  return (
    <FormField
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute inset-y-0 right-0 px-4 font-mono text-[11px] uppercase tracking-wider text-bone/45 transition-colors hover:text-accent cursor-pointer"
          aria-label={visible ? 'Hide password' : 'Show password'}
          tabIndex={-1}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      }
    />
  )
}
