import { useState } from 'react'
import FormField from './FormField.jsx'

export default function PasswordField(props) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <FormField {...props} type={visible ? 'text' : 'password'} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        className="absolute right-0 top-6 py-2 text-[11px] font-bold uppercase tracking-wider text-charcoal/50 hover:text-accent transition-colors cursor-pointer"
        aria-label={visible ? 'Hide password' : 'Show password'}
        tabIndex={-1}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}
