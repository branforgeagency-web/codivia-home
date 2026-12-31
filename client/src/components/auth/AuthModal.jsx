import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FaLock, FaTimes } from 'react-icons/fa'
import CodiviaLogo from '../ui/CodiviaLogo.jsx'
import { departments as staticDepartments } from '../../data/departments.js'
import { usePublicDepartments } from '../../hooks/usePublicDepartments.js'
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock.js'
import { useEscapeKey } from '../../hooks/useEscapeKey.js'
import AuthForm from './AuthForm.jsx'
import { AUTH_MODE } from './authModes.js'

const HEADINGS = {
  [AUTH_MODE.SIGN_IN]: {
    lines: ['Welcome', 'back.'],
    subtitle: 'Pick up where you left off — your charts, scores and auditor feedback are waiting.',
  },
  [AUTH_MODE.SIGN_UP]: {
    lines: ['Start coding', 'for free.'],
    subtitle: 'Create your account to practise on real-format hospital charts, scored on every check.',
  },
}

const pointsOf = (totalDepartments) => [
  ['13,200+', 'de-identified practice charts'],
  [String(totalDepartments), 'clinical departments'],
  ['Human', 'auditor review on every chart'],
]

function ModeTabs({ mode, onChange, disabled }) {
  return (
    <div role="tablist" className="flex w-full items-center rounded-full border border-bone/10 bg-bone/[0.03] p-1">
      {[
        { value: AUTH_MODE.SIGN_IN, label: 'Sign in' },
        { value: AUTH_MODE.SIGN_UP, label: 'Create account' },
      ].map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={mode === tab.value}
          disabled={disabled}
          onClick={() => onChange(tab.value)}
          className={`flex-1 rounded-full px-3 py-2.5 text-sm transition-colors cursor-pointer disabled:cursor-not-allowed ${
            mode === tab.value ? 'bg-bone font-semibold text-charcoal' : 'text-bone/60 hover:text-bone'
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
    <div className="mb-6 flex items-center gap-3 rounded-2xl border border-accent/30 bg-accent/10 p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-charcoal">
        <FaLock className="h-3.5 w-3.5" />
      </span>
      <p className="text-sm text-bone/75">
        Sign in or create an account to open <strong className="text-bone">{departmentName}</strong> practice charts.
      </p>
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
  const { departments: apiDepartments, totalDepartments } = usePublicDepartments()

  // pendingDeptId is the API key (e.g. ED_PRO); older links may still use the static ids.
  const targetDepartmentName = useMemo(() => {
    if (!pendingDeptId) return null
    const fromApi = apiDepartments.find((dept) => dept.key === pendingDeptId)
    const fromStatic = staticDepartments.find((dept) => dept.id === pendingDeptId)
    return fromApi?.name || fromStatic?.name || null
  }, [apiDepartments, pendingDeptId])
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
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={heading.lines.join(" ")}
            initial={{ opacity: 0, scale: 0.97, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 16 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 grid max-h-[calc(100dvh-1.5rem)] w-full grid-rows-[minmax(0,1fr)] overflow-hidden rounded-[28px] border border-bone/10 bg-[#121110] text-bone shadow-[0_60px_120px_-30px_rgba(0,0,0,0.9)] sm:max-h-[calc(100dvh-3rem)] ${
              mode === AUTH_MODE.SIGN_UP ? 'max-w-[1080px] md:grid-cols-[0.8fr_1.2fr]' : 'max-w-[960px] md:grid-cols-[1fr_1.1fr]'
            }`}
          >
            <button
              type="button"
              onClick={requestClose}
              disabled={isBusy}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-bone/15 text-bone/70 transition hover:border-bone hover:text-bone disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              aria-label="Close"
            >
              <FaTimes className="h-3.5 w-3.5" />
            </button>

            {/* Left: editorial panel */}
            <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-bone/10 p-10 short:p-8 md:flex">
              <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-accent/25 blur-[110px]" aria-hidden="true" />
              <div className="relative">
                <CodiviaLogo variant="compact" theme="dark" height={28} showTagline={false} />
              </div>
              <div className="relative">
                <AnimatePresence mode="wait">
                  <motion.h2
                    key={mode}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="text-[clamp(2.6rem,4.4vw,3.8rem)] font-semibold leading-[0.95] tracking-[-0.04em]"
                  >
                    {heading.lines[0]}
                    <br />
                    <span className="font-serif-display font-normal text-accent">{heading.lines[1]}</span>
                  </motion.h2>
                </AnimatePresence>
                <p className="mt-5 max-w-xs text-bone/60">{heading.subtitle}</p>
                <dl className="mt-10 space-y-4 border-t border-bone/10 pt-6 short:mt-6 short:space-y-2 short:pt-4">
                  {pointsOf(totalDepartments).map(([value, label]) => (
                    <div key={label} className="flex items-baseline gap-3">
                      <dt className="font-mono text-sm text-accent">{value}</dt>
                      <dd className="text-sm text-bone/55">{label}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </aside>

            {/* Right: form */}
            <div data-lenis-prevent className="min-h-0 overflow-y-auto overscroll-contain p-6 pt-16 sm:p-10 sm:pt-16 md:pt-4 short:md:pb-5">
              <div className="md:hidden">
                <h2 className="text-4xl font-semibold leading-[0.95] tracking-[-0.04em]">
                  {heading.lines[0]} <span className="font-serif-display font-normal text-accent">{heading.lines[1]}</span>
                </h2>
                <p className="mt-3 text-sm text-bone/60">{heading.subtitle}</p>
              </div>

              <div className="mt-8 md:mt-0 md:pr-8">
                <ModeTabs mode={mode} onChange={setMode} disabled={isBusy} />
              </div>

              <div className="mt-8 short:mt-5">
                {targetDepartmentName && <DepartmentGateNotice departmentName={targetDepartmentName} />}
                <AuthForm mode={mode} onModeChange={setMode} onAuthenticated={onAuthenticated} onPendingChange={setIsBusy} />
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
