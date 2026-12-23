import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import CodiviaLogo from '../ui/CodiviaLogo.jsx'
import { departments } from '../../data/departments.js'
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock.js'
import { useEscapeKey } from '../../hooks/useEscapeKey.js'
import MedicalCoderIllustration from './MedicalCoderIllustration.jsx'
import AuthForm from './AuthForm.jsx'
import { AUTH_MODE } from './authModes.js'

const HEADINGS = {
  [AUTH_MODE.SIGN_IN]: {
    prefix: 'Clinical',
    highlight: 'Sign In',
    subtitle: 'Access your 13,200+ patient practice charts & hiring audit score',
  },
  [AUTH_MODE.SIGN_UP]: {
    prefix: 'Coder',
    highlight: 'Registration',
    subtitle: 'Create your free account to unlock 13,200+ practice charts',
  },
}

function ModeTabs({ mode, onChange, disabled }) {
  return (
    <div role="tablist" className="max-w-xs w-full mx-auto p-1 rounded-full bg-charcoal/5 border border-charcoal/10 flex items-center">
      {[
        { value: AUTH_MODE.SIGN_IN, label: 'Sign In' },
        { value: AUTH_MODE.SIGN_UP, label: 'Sign Up' },
      ].map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={mode === tab.value}
          disabled={disabled}
          onClick={() => onChange(tab.value)}
          className={`flex-1 py-1.5 px-3 rounded-full text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed ${
            mode === tab.value ? 'bg-white text-accent shadow-xs font-extrabold' : 'text-charcoal/60 hover:text-charcoal'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

function DepartmentGateNotice({ departmentName }) {
  return (
    <div className="mb-4 rounded-2xl bg-amber-500/10 border-2 border-amber-500/30 p-3 flex items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white text-sm shadow-xs">
        🔒
      </span>
      <div className="text-xs">
        <span className="font-mono font-bold uppercase text-amber-900 tracking-wider block text-[10px]">
          Department Access Gate
        </span>
        <p className="text-charcoal/80 font-medium">
          Sign in or create an account to unlock <strong>{departmentName}</strong> clinical practice charts.
        </p>
      </div>
    </div>
  )
}

export default function AuthModal({
  isOpen,
  onClose,
  onAuthenticated,
  pendingDeptId,
  initialMode = AUTH_MODE.SIGN_IN,
}) {
  const [mode, setMode] = useState(initialMode)
  const [isBusy, setIsBusy] = useState(false)

  const targetDepartment = departments.find((dept) => dept.id === pendingDeptId)
  const heading = HEADINGS[mode]

  useEffect(() => {
    if (!isOpen) return
    setMode(initialMode)
    setIsBusy(false)
  }, [isOpen, initialMode])

  const requestClose = useCallback(() => {
    if (!isBusy) onClose()
  }, [isBusy, onClose])

  useBodyScrollLock(isOpen)
  useEscapeKey(isOpen, requestClose)

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={requestClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="relative z-10 flex w-full max-w-[880px] max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] flex-col overflow-hidden rounded-[24px] sm:rounded-[28px] border border-accent/25 bg-white text-charcoal shadow-[0_25px_60px_-15px_rgba(242,103,34,0.25)]"
          >
            <header className="relative shrink-0 border-b border-charcoal/10 px-5 pt-5 pb-4 sm:px-10 sm:pt-7 sm:pb-5 flex flex-col items-center text-center">
              <button
                type="button"
                onClick={requestClose}
                disabled={isBusy}
                className="absolute top-3 right-3 sm:top-4 sm:right-4 h-9 w-9 rounded-full bg-charcoal/5 hover:bg-accent/15 border border-charcoal/15 hover:border-accent/30 flex items-center justify-center text-charcoal hover:text-accent transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                aria-label="Close"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              <CodiviaLogo variant="full" theme="light" height={30} showTagline={false} />
              <h2 id="auth-modal-title" className="mt-2 font-sans text-xl sm:text-3xl font-normal">
                {heading.prefix} <span className="font-extrabold text-accent">{heading.highlight}</span>
              </h2>
              <p className="text-[11px] sm:text-xs font-mono text-charcoal/60 mt-1 mb-3 sm:mb-4">{heading.subtitle}</p>

              <ModeTabs mode={mode} onChange={setMode} disabled={isBusy} />
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-5 sm:px-10 sm:py-8">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-center">
                <div className="hidden md:flex md:col-span-5 flex-col items-center justify-center md:border-r border-charcoal/10 md:pr-6">
                  <MedicalCoderIllustration />
                  <span className="mt-2 font-mono text-[11px] font-bold text-accent bg-accent/10 px-3 py-1 rounded-full border border-accent/25">
                    ✦ Codivia Clinical Workstation
                  </span>
                </div>

                <div className="md:col-span-7">
                  {targetDepartment && <DepartmentGateNotice departmentName={targetDepartment.name} />}
                  <AuthForm
                    mode={mode}
                    onModeChange={setMode}
                    onAuthenticated={onAuthenticated}
                    onPendingChange={setIsBusy}
                  />
                </div>
              </div>

              <p className="mt-6 sm:mt-8 pt-4 border-t border-charcoal/10 text-center text-[10px] font-mono text-charcoal/40">
                © 2026 CODIVIA CLINICAL EHR • Practice-First Medical Coding Workstation
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
