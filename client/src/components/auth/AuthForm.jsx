import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { useAsyncAction } from '../../hooks/useAsyncAction.js'
import { validateSignIn, validateSignUp } from '../../utils/authValidators.js'
import { ORGANIZATION_MAX_LENGTH, ORGANIZATION_TYPES, organizationTypeOf } from '../../utils/organizations.js'
import FormField from './FormField.jsx'
import PasswordField from './PasswordField.jsx'
import { AUTH_MODE } from './authModes.js'

const INITIAL_VALUES = {
  name: '',
  email: '',
  password: '',
  phone: '',
  organizationType: '',
  organization: '',
  rememberMe: true,
  agreeTerms: false,
}

export default function AuthForm({ mode, onModeChange, onAuthenticated, onPendingChange }) {
  const { signIn, signUp } = useAuth()
  const [values, setValues] = useState(INITIAL_VALUES)
  const [fieldErrors, setFieldErrors] = useState({})
  const organizationType = organizationTypeOf(values.organizationType)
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

  // The name typed for a college is not kept for a company.
  const changeOrganizationType = (event) => {
    updateField('organizationType')(event)
    setValues((current) => ({ ...current, organization: '' }))
    setFieldErrors(({ organization: _removed, ...rest }) => rest)
  }

  const buildPayload = () =>
    isSignUp
      ? {
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
          phone: values.phone.trim(),
          organizationType: organizationType?.key,
          organization: organizationType ? values.organization.trim() : undefined,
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
          className="rounded-2xl border border-red-400/30 bg-red-500/10 p-3.5 flex items-center gap-2 text-sm text-red-300"
        >
          <span className="h-2 w-2 rounded-full bg-red-400 shrink-0" />
          <span>{submitError.message}</span>
        </div>
      )}

      <fieldset disabled={isPending} className="space-y-4 sm:space-y-5 short:space-y-3">
        <div className={isSignUp ? 'grid grid-cols-1 items-start gap-4 sm:grid-cols-2' : 'space-y-4 sm:space-y-5'}>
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

          {isSignUp && (
            <>
              <FormField
                label="Phone"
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
                as="select"
                label="College or company"
                value={values.organizationType}
                onChange={changeOrganizationType}
                error={fieldErrors.organizationType}
              >
                <option value="" className="bg-charcoal text-bone">
                  Select (optional)
                </option>
                {ORGANIZATION_TYPES.map((type) => (
                  <option key={type.key} value={type.key} className="bg-charcoal text-bone">
                    {type.label}
                  </option>
                ))}
              </FormField>
            </>
          )}

          {isSignUp && organizationType && (
            <FormField
              label={organizationType.nameLabel}
              type="text"
              autoComplete="organization"
              value={values.organization}
              onChange={updateField('organization')}
              placeholder={organizationType.placeholder}
              error={fieldErrors.organization}
              maxLength={ORGANIZATION_MAX_LENGTH}
            />
          )}

          <div className={isSignUp && !organizationType ? 'sm:col-span-2' : ''}>
            <PasswordField
              label="Password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              value={values.password}
              onChange={updateField('password')}
              placeholder={isSignUp ? '8+ characters: Aa, 1, #' : '••••••••••••'}
              error={fieldErrors.password}
              maxLength={128}
            />
          </div>
        </div>

        {isSignUp ? (
          <div className="pt-1">
            <label className="flex items-start gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={values.agreeTerms}
                onChange={updateField('agreeTerms')}
                className="h-4 w-4 mt-0.5 rounded accent-[#F26722] cursor-pointer"
              />
              <span className="text-sm text-bone/60">
                I agree to the Practice-First Terms and HIPAA Simulated Data Agreement.
              </span>
            </label>
            {fieldErrors.agreeTerms && (
              <p role="alert" className="mt-1 text-xs text-red-400">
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
              className="h-4 w-4 rounded accent-[#F26722] cursor-pointer"
            />
            <span className="text-sm text-bone/60">Keep me signed in</span>
          </label>
        )}

        <button
          type="submit"
          aria-busy={isPending}
          className="group relative w-full rounded-full bg-accent py-4 short:py-3 text-sm font-semibold text-charcoal transition-colors duration-300 hover:bg-bone disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer flex items-center justify-center gap-2"
        >
                    {isPending ? (
            <>
              <span className="h-4 w-4 rounded-full border-2 border-charcoal/30 border-t-charcoal animate-spin" />
              <span>{isSignUp ? 'Creating your account…' : 'Signing in…'}</span>
            </>
          ) : (
            <span className="flex items-center gap-2 relative z-10">
              <span>{isSignUp ? 'Create my account' : 'Sign in'}</span>
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </span>
          )}
        </button>
      </fieldset>

      <p className="text-center text-sm text-bone/50 short:hidden">
        {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
        <button
          type="button"
          disabled={isPending}
          onClick={() => onModeChange(isSignUp ? AUTH_MODE.SIGN_IN : AUTH_MODE.SIGN_UP)}
          className="font-semibold text-accent hover:text-bone transition-colors cursor-pointer disabled:opacity-50"
        >
          {isSignUp ? 'Sign In' : 'Create an account'}
        </button>
      </p>
    </form>
  )
}
