import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { useAsyncAction } from '../../hooks/useAsyncAction.js'
import { validateSignIn, validateSignUp } from '../../utils/authValidators.js'
import FormField from './FormField.jsx'
import PasswordField from './PasswordField.jsx'
import { AUTH_MODE } from './authModes.js'

const INITIAL_VALUES = {
  name: '',
  email: '',
  password: '',
  phone: '',
  organization: '',
  rememberMe: true,
  agreeTerms: false,
}

export default function AuthForm({ mode, onModeChange, onAuthenticated, onPendingChange }) {
  const { signIn, signUp } = useAuth()
  const [values, setValues] = useState(INITIAL_VALUES)
  const [fieldErrors, setFieldErrors] = useState({})
  const isSignUp = mode === AUTH_MODE.SIGN_UP

  const submission = useAsyncAction((payload) => (isSignUp ? signUp(payload) : signIn(payload)))
  const { isPending, error: submitError, reset: resetSubmitError } = submission

  useEffect(() => {
    onPendingChange?.(isPending)
  }, [isPending, onPendingChange])

  useEffect(() => {
    setFieldErrors({})
    resetSubmitError()
    setValues((current) => ({ ...current, password: '' }))
  }, [mode, resetSubmitError])

  const updateField = (field) => (event) => {
    const { type, checked, value } = event.target
    setValues((current) => ({ ...current, [field]: type === 'checkbox' ? checked : value }))
    if (fieldErrors[field]) setFieldErrors(({ [field]: _removed, ...rest }) => rest)
    if (submitError) resetSubmitError()
  }

  const buildPayload = () =>
    isSignUp
      ? {
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
          phone: values.phone.trim() || undefined,
          organization: values.organization.trim() || undefined,
        }
      : {
          email: values.email.trim(),
          password: values.password,
          rememberMe: values.rememberMe,
        }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isPending) return

    const errors = isSignUp ? validateSignUp(values) : validateSignIn(values)
    setFieldErrors(errors)
    if (Object.keys(errors).length) return

    const result = await submission.run(buildPayload())
    if (result.ok) {
      onAuthenticated?.(result.data)
      return
    }
    if (result.error?.fieldErrors) setFieldErrors(result.error.fieldErrors)
  }

  const hasFieldErrorsFromServer = submitError?.errors?.length > 0

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
      {submitError && !hasFieldErrorsFromServer && (
        <div
          role="alert"
          className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 flex items-center gap-2 text-xs font-semibold text-red-600"
        >
          <span className="h-2 w-2 rounded-full bg-red-500 shrink-0" />
          <span>{submitError.message}</span>
        </div>
      )}

      <fieldset disabled={isPending} className="space-y-4 sm:space-y-5">
        {isSignUp && (
          <FormField
            label="Full Name"
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={updateField('name')}
            placeholder="Priya Sharma"
            error={fieldErrors.name}
            maxLength={100}
          />
        )}

        <FormField
          label="Email Address"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={values.email}
          onChange={updateField('email')}
          placeholder="coder@hospital.org"
          error={fieldErrors.email}
          maxLength={254}
        />

        <PasswordField
          label="Password"
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          value={values.password}
          onChange={updateField('password')}
          placeholder={isSignUp ? 'Min. 8 characters, letters & numbers' : '••••••••••••'}
          error={fieldErrors.password}
          maxLength={128}
        />

        {isSignUp && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <FormField
              label="Phone (optional)"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              value={values.phone}
              onChange={updateField('phone')}
              placeholder="9876543210"
              error={fieldErrors.phone}
              maxLength={16}
            />
            <FormField
              label="Organization (optional)"
              type="text"
              autoComplete="organization"
              value={values.organization}
              onChange={updateField('organization')}
              placeholder="ABC College"
              error={fieldErrors.organization}
              maxLength={150}
            />
          </div>
        )}

        {isSignUp ? (
          <div className="pt-1">
            <label className="flex items-start gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={values.agreeTerms}
                onChange={updateField('agreeTerms')}
                className="h-4 w-4 mt-0.5 rounded border-charcoal/30 accent-[#FF6B00] cursor-pointer"
              />
              <span className="text-xs font-medium text-charcoal/70">
                I agree to the Practice-First Terms and HIPAA Simulated Data Agreement.
              </span>
            </label>
            {fieldErrors.agreeTerms && (
              <p role="alert" className="mt-1 text-[11px] font-semibold text-red-600">
                {fieldErrors.agreeTerms}
              </p>
            )}
          </div>
        ) : (
          <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={values.rememberMe}
              onChange={updateField('rememberMe')}
              className="h-4 w-4 rounded border-charcoal/30 accent-[#FF6B00] cursor-pointer"
            />
            <span className="text-xs font-medium text-charcoal/70">Keep me signed in</span>
          </label>
        )}

        <button
          type="submit"
          aria-busy={isPending}
          className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-[#FF6B00] via-[#FF8A33] to-[#FF5500] hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-80 disabled:active:scale-100 text-white font-black text-sm py-3.5 sm:py-4 shadow-[0_8px_25px_rgba(242,103,34,0.38)] transition-all cursor-pointer flex items-center justify-center gap-2 border border-white/25"
        >
          <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out pointer-events-none" />
          {isPending ? (
            <>
              <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              <span>{isSignUp ? 'Creating Account...' : 'Signing In...'}</span>
            </>
          ) : (
            <span className="flex items-center gap-2 relative z-10">
              <span>{isSignUp ? 'Create Coder Account' : 'Sign In to Workspace'}</span>
              <span className="font-bold transition-transform group-hover:translate-x-1">→</span>
            </span>
          )}
        </button>
      </fieldset>

      <p className="text-center text-xs text-charcoal/60">
        {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
        <button
          type="button"
          disabled={isPending}
          onClick={() => onModeChange(isSignUp ? AUTH_MODE.SIGN_IN : AUTH_MODE.SIGN_UP)}
          className="font-bold text-accent hover:underline cursor-pointer disabled:opacity-50"
        >
          {isSignUp ? 'Sign In' : 'Create an account'}
        </button>
      </p>
    </form>
  )
}
