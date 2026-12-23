import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FaArrowLeft, FaArrowRight, FaCheck, FaExclamationTriangle, FaLock, FaTimes } from 'react-icons/fa'
import { getDepartmentCases } from '../../data/departmentCases.js'
import PackageBrowser from '../packages/PackageBrowser.jsx'
import { formatCurrency } from '../../utils/formatCurrency.js'
import { usePublicDepartments } from '../../hooks/usePublicDepartments.js'
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock.js'
import { toDepartmentView } from '../../utils/departmentView.js'
import { departmentIcon } from '../../utils/departmentIcon.js'
import CodiviaLogo from '../ui/CodiviaLogo.jsx'
import { useCheckout } from '../../features/payment/index.js'
import SceneLayer from '../../home/SceneLayer.jsx'
import CursorFollower from '../../home/CursorFollower.jsx'
import { scrollToTarget, scrollToTop, startSmoothScroll } from '../../home/scroll.js'
import { MaskLines, PillButton, Reveal, SceneSlot, SectionLabel } from '../../home/ui.jsx'
import { DepartmentRow } from '../../home/sections/Departments.jsx'
import '../../home/home.css'

const hasValue = (value) => value && value !== '—'

// Ring that fills as trial charts are solved.
function ProgressRing({ value, total }) {
  const ratio = total ? value / total : 0
  const circumference = 2 * Math.PI * 26
  return (
    <div className="inline-flex items-center gap-4 rounded-full border border-bone/10 bg-bone/[0.03] py-2 pl-2 pr-6">
      <div className="relative h-16 w-16">
        <svg viewBox="0 0 60 60" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="30" cy="30" r="26" fill="none" stroke="rgba(245,241,236,0.1)" strokeWidth="4" />
          <motion.circle
            cx="30"
            cy="30"
            r="26"
            fill="none"
            stroke="#F26722"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            animate={{ strokeDashoffset: circumference * (1 - ratio) }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-xs text-bone">{Math.round(ratio * 100)}%</span>
      </div>
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-bone/45">Trial progress</p>
        <p className="mt-1 text-sm font-semibold text-bone">
          {value} of {total} solved
        </p>
      </div>
    </div>
  )
}

function CodeField({ label, hint, value, onChange, placeholder, status }) {
  const ring =
    status === 'correct' ? 'border-emerald-400/60' : status === 'mismatch' ? 'border-amber-400/60' : 'border-bone/15 focus:border-accent'
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/55">
        {label}
        {hint && <span className="normal-case tracking-normal text-bone/35">{hint}</span>}
      </span>
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        spellCheck="false"
        autoComplete="off"
        className={`mt-2 w-full rounded-2xl border bg-bone/[0.04] px-5 py-3.5 font-mono text-base uppercase text-bone placeholder:normal-case placeholder:text-bone/25 transition-colors focus:bg-bone/[0.07] focus:outline-none ${ring}`}
      />
    </label>
  )
}

export default function DepartmentLandingPage({ deptId, onBack, onCheckout, user, onSignOut, isSigningOut = false }) {
  const { departments: apiDepartments, isLoading: isLoadingDepartments } = usePublicDepartments()
  const departments = useMemo(() => apiDepartments.map(toDepartmentView), [apiDepartments])
  const dept =
    departments.find((d) => d.id === deptId) ||
    toDepartmentView({ key: deptId, name: isLoadingDepartments ? 'Loading…' : deptId })
  const trialCases = getDepartmentCases(dept.detailId, dept.name)
  const DeptIcon = departmentIcon(dept)

  const [activeCaseIndex, setActiveCaseIndex] = useState(0)
  const [userIcd, setUserIcd] = useState('')
  const [userCpt, setUserCpt] = useState('')
  const [userHcpcs, setUserHcpcs] = useState('')
  const [validationResult, setValidationResult] = useState(null)
  const [caseProgress, setCaseProgress] = useState({})
  const [showCheckoutModal, setShowCheckoutModal] = useState(false)
  const [checkoutPackage, setCheckoutPackage] = useState(null)
  const [scrolled, setScrolled] = useState(false)
  const { isBusy: isCheckoutBusy, paymentsEnabled } = useCheckout()
  const paymentsUnavailable = paymentsEnabled === false

  useBodyScrollLock(showCheckoutModal)
  useEffect(() => startSmoothScroll(), [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const activeCase = trialCases[activeCaseIndex] || trialCases[0]

  // A different department starts from the top with the first chart.
  useEffect(() => {
    setActiveCaseIndex(0)
    setCaseProgress({})
    scrollToTop()
  }, [dept.id])

  // Reset inputs when switching cases
  useEffect(() => {
    setUserIcd('')
    setUserCpt('')
    setUserHcpcs('')
    setValidationResult(null)
  }, [dept.id, activeCaseIndex])

  // Sub-second validation logic
  const handleValidateCode = (e) => {
    e?.preventDefault()
    if (!activeCase) return

    const enteredIcd = userIcd.toUpperCase().trim()
    const enteredCpt = userCpt.toUpperCase().trim()
    const enteredHcpcs = userHcpcs.toUpperCase().trim()

    // Normalize for comparison
    const expectedIcds = (activeCase.expectedCodes.icd || []).map((c) => c.toUpperCase())
    const expectedCpts = (activeCase.expectedCodes.cpt || []).map((c) => c.toUpperCase())
    const expectedHcpcsList = (activeCase.expectedCodes.hcpcs || []).map((c) => c.toUpperCase())

    const icdMatch = expectedIcds.some((c) => enteredIcd.includes(c) || c.includes(enteredIcd))
    const cptMatch = expectedCpts.some((c) => enteredCpt.includes(c) || c.includes(enteredCpt))
    const hcpcsMatch =
      expectedHcpcsList.length === 0 ||
      expectedHcpcsList.some((c) => enteredHcpcs.includes(c) || c.includes(enteredHcpcs))

    const isCorrect = (icdMatch || !enteredIcd) && (cptMatch || !enteredCpt) && (enteredIcd !== '' || enteredCpt !== '')

    const result = {
      isCorrect,
      icdStatus: icdMatch ? 'correct' : 'mismatch',
      cptStatus: cptMatch ? 'correct' : 'mismatch',
      hcpcsStatus: hcpcsMatch ? 'correct' : 'neutral',
      expectedIcd: activeCase.expectedCodes.icd.join(', '),
      expectedCpt: activeCase.expectedCodes.cpt.join(', '),
      expectedHcpcs: activeCase.expectedCodes.hcpcs.join(', ') || 'None required',
      rationale: activeCase.rationale,
    }

    setValidationResult(result)
    setCaseProgress((prev) => ({
      ...prev,
      [activeCase.id]: isCorrect ? 'passed' : 'attempted',
    }))
  }

  const completedCount = Object.values(caseProgress).filter((status) => status === 'passed').length

  const handleBuyPack = (pkg, currency) => {
    setCheckoutPackage({ ...pkg, formattedPrice: formatCurrency(pkg.price, currency) })
    setShowCheckoutModal(true)
  }

  const goToAllSpecialties = () => {
    if (onBack) onBack()
    else window.location.hash = ''
    // the home page mounts and starts its smooth scroll first
    setTimeout(() => scrollToTarget('departments'), 400)
  }

  const codeRanges = [
    { label: 'ICD-10-CM', value: dept.icd },
    { label: 'CPT®', value: dept.cpt },
    { label: 'HCPCS Level II', value: dept.hcpcs },
  ]
  const knownRanges = codeRanges.filter((range) => hasValue(range.value))
  const nextCaseIndex = activeCaseIndex + 1 < trialCases.length ? activeCaseIndex + 1 : null

  return (
    <div className="home-page relative flex min-h-screen flex-col overflow-x-clip selection:bg-accent selection:text-white">
      <SceneLayer variant="helix" />
      <div className="home-vignette" aria-hidden="true" />
      <div className="home-grain" aria-hidden="true" />

      {/* ============================== HEADER ============================== */}
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          scrolled ? 'border-b border-bone/[0.06] bg-[#0A0908]/75 backdrop-blur-xl' : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-10">
          <div className="flex min-w-0 items-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to home"
              className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-bone/20 text-bone transition hover:border-accent hover:bg-accent hover:text-charcoal cursor-pointer"
            >
              <FaArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
            </button>
            <button type="button" onClick={onBack} className="hidden shrink-0 cursor-pointer sm:block" aria-label="Codivia home">
              <CodiviaLogo variant="compact" theme="dark" height={28} showTagline={false} />
            </button>
            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/40 md:flex">
              <button type="button" onClick={goToAllSpecialties} className="transition hover:text-bone cursor-pointer">
                Specialties
              </button>
              <span>/</span>
              <span className="truncate text-accent">{dept.name}</span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {user && (
              <>
                <span className="hidden text-sm text-bone/70 lg:inline">Hi, {user.name?.split(' ')[0] || user.email?.split('@')[0] || 'Coder'}</span>
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={isSigningOut}
                  className="hidden rounded-full border border-bone/20 px-5 py-2.5 text-sm font-medium text-bone transition hover:border-bone disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex cursor-pointer"
                >
                  {isSigningOut ? 'Signing out…' : 'Sign out'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => scrollToTarget('pricing-packs')}
              className="rounded-full bg-bone px-5 py-2.5 text-sm font-semibold text-charcoal transition hover:bg-accent cursor-pointer"
            >
              Unlock charts
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* ============================== HERO ============================== */}
        <section className="relative flex min-h-[100svh] items-center pb-16 pt-32 sm:pt-36">
          <div className="mx-auto grid w-full max-w-[1440px] items-center gap-12 px-5 sm:px-10 lg:grid-cols-[1.25fr_1fr]">
            <div>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-wrap items-center gap-3"
              >
                {dept.imageUrl ? (
                  <img src={dept.imageUrl} alt="" className="h-12 w-12 rounded-full border border-bone/15 object-cover" />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-bone/15 text-accent">
                    <DeptIcon className="h-5 w-5" aria-hidden="true" />
                  </span>
                )}
                <SectionLabel index={dept.index}>Specialty</SectionLabel>
                <span className="flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  {trialCases.length} free trial charts
                </span>
              </motion.div>

              <h1 className="mt-8 text-[clamp(2.8rem,6.4vw,6.6rem)] font-semibold leading-[0.92] tracking-[-0.045em] text-bone">
                <MaskLines key={dept.id} immediate delay={0.15} lines={[dept.name, <span className="font-serif-display text-accent">coding sandbox.</span>]} />
              </h1>

              <Reveal delay={0.4} className="mt-8 max-w-xl text-lg leading-relaxed text-bone/65">
                {dept.focus}
              </Reveal>

              <Reveal delay={0.5} className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-t border-bone/10 pt-6">
                {(knownRanges.length ? knownRanges : [{ label: 'Coding systems', value: 'ICD-10-CM · CPT® · HCPCS II' }]).map((range) => (
                  <div key={range.label}>
                    <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-bone/40">{range.label}</p>
                    <p className="mt-1.5 font-mono text-sm text-bone">{range.value}</p>
                  </div>
                ))}
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-bone/40">Chart library</p>
                  <p className="mt-1.5 font-mono text-sm text-accent">{Number(dept.charts || 0).toLocaleString('en-IN')} charts</p>
                </div>
              </Reveal>

              <Reveal delay={0.6} className="mt-10 flex flex-wrap gap-3">
                <PillButton onClick={() => scrollToTarget('trial-sandbox')}>Practice {trialCases.length} free charts</PillButton>
                <PillButton variant="ghost" onClick={() => scrollToTarget('pricing-packs')}>
                  Buy chart packs
                </PillButton>
              </Reveal>
            </div>

            {/* the 3D DNA helix sits here */}
            <SceneSlot portrait name="hero" className="order-first mx-auto w-full max-w-[13rem] sm:max-w-[16rem] lg:order-none lg:ml-auto lg:mr-12 lg:max-w-[22rem]" />
          </div>
        </section>

        {/* ============================== TRIAL SANDBOX ============================== */}
        <section id="trial-sandbox" className="relative py-24 sm:py-32">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-10">
            {/* helix on the left, copy on the right */}
            <div className="flex flex-col justify-between gap-10 lg:flex-row-reverse lg:items-center">
              <div className="lg:max-w-[38rem]">
                <SectionLabel index="01">Free trial</SectionLabel>
                <h2 className="mt-8 text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-bone">
                  <MaskLines lines={[`Code ${trialCases.length} real charts,`, <span className="font-serif-display text-accent">on the house.</span>]} />
                </h2>
                <Reveal className="mt-6 max-w-md text-bone/60">
                  Read each encounter, enter your ICD-10-CM and CPT® codes, and get instant feedback with the clinical rationale.
                </Reveal>
                <Reveal className="mt-8">
                  <ProgressRing value={completedCount} total={trialCases.length} />
                </Reveal>
              </div>
              <SceneSlot portrait name="trial" className="w-full max-w-[11rem] sm:max-w-[13rem] lg:ml-24 lg:w-[15rem] lg:max-w-none" />
            </div>

            {/* Case tabs */}
            <div className="no-scrollbar mt-14 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Trial charts">
              {trialCases.map((c, idx) => {
                const isSelected = activeCaseIndex === idx
                const status = caseProgress[c.id]
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveCaseIndex(idx)}
                    className={`flex shrink-0 items-center gap-3 rounded-full border py-2 pl-2 pr-5 text-left text-sm transition-colors cursor-pointer ${
                      isSelected ? 'border-bone bg-bone text-charcoal' : 'border-bone/15 text-bone/70 hover:border-bone/40 hover:text-bone'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full font-mono text-[11px] ${
                        status === 'passed' ? 'bg-emerald-400 text-charcoal' : isSelected ? 'bg-accent text-charcoal' : 'bg-bone/10 text-bone'
                      }`}
                    >
                      {status === 'passed' ? <FaCheck className="h-2.5 w-2.5" /> : idx + 1}
                    </span>
                    <span className="max-w-[180px] truncate font-medium sm:max-w-[240px]">{c.title}</span>
                  </button>
                )
              })}
            </div>

            {activeCase && (
              <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
                {/* The chart, printed on paper */}
                <AnimatePresence mode="wait">
                  <motion.article
                    key={activeCase.id}
                    initial={{ opacity: 0, y: 30, rotate: -1 }}
                    animate={{ opacity: 1, y: 0, rotate: -0.4 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className="rounded-[28px] bg-[#F6F1EB] p-7 text-charcoal shadow-[0_40px_80px_-20px_rgba(0,0,0,0.7)] sm:p-10"
                  >
                    <div className="flex items-start justify-between gap-4 border-b border-charcoal/10 pb-5">
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-charcoal/50">
                          Encounter {activeCase.id.toUpperCase()} · {activeCase.patient.setting}
                        </p>
                        <h3 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">{activeCase.title}</h3>
                        <p className="mt-1 text-sm text-charcoal/55">
                          Patient: {activeCase.patient.age}-year-old {activeCase.patient.gender.toLowerCase()} · {dept.name}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-charcoal px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-bone">No PHI</span>
                    </div>
                    <div data-lenis-prevent className="mt-6 max-h-[30rem] space-y-5 overflow-y-auto pr-2 text-[15px] leading-relaxed text-charcoal/80">
                      {[
                        ['History of present illness', activeCase.hpi],
                        ['Exam & diagnostics', activeCase.exam],
                        ['Procedure', activeCase.procedure],
                        ['Findings', activeCase.findings],
                      ].map(([label, text]) => (
                        <div key={label}>
                          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">{label}</p>
                          <p className="mt-1.5">{text}</p>
                        </div>
                      ))}
                    </div>
                  </motion.article>
                </AnimatePresence>

                {/* The coding panel */}
                <div className="rounded-[28px] border border-bone/10 bg-[#121110]/80 p-7 backdrop-blur-xl sm:p-10">
                  <div className="flex items-center justify-between gap-4">
                    <p className="font-mono text-xs uppercase tracking-[0.25em] text-bone/45">
                      Chart {activeCaseIndex + 1} of {trialCases.length}
                    </p>
                    <span className="rounded-full border border-bone/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-bone/50">Instant check</span>
                  </div>
                  <h3 className="mt-4 text-2xl font-semibold tracking-tight text-bone">Assign the codes</h3>

                  <form onSubmit={handleValidateCode} className="mt-8 space-y-5">
                    <CodeField
                      label="ICD-10-CM diagnosis"
                      value={userIcd}
                      onChange={(e) => setUserIcd(e.target.value)}
                      placeholder="e.g. R07.9"
                      status={validationResult?.icdStatus}
                    />
                    <CodeField
                      label="CPT® procedure + modifiers"
                      value={userCpt}
                      onChange={(e) => setUserCpt(e.target.value)}
                      placeholder="e.g. 99285-25"
                      status={validationResult?.cptStatus}
                    />
                    <CodeField
                      label="HCPCS Level II"
                      hint="optional"
                      value={userHcpcs}
                      onChange={(e) => setUserHcpcs(e.target.value)}
                      placeholder="e.g. C1761 (if applicable)"
                      status={validationResult?.hcpcsStatus === 'correct' && userHcpcs ? 'correct' : undefined}
                    />
                    <button
                      type="submit"
                      className="group mt-2 flex w-full items-center justify-center gap-3 rounded-full bg-accent py-4 text-sm font-semibold tracking-wide text-charcoal transition-colors hover:bg-bone cursor-pointer"
                    >
                      Check my codes
                      <FaArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                    </button>
                  </form>

                  <AnimatePresence>
                    {validationResult && (
                      <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className={`mt-6 rounded-2xl border p-5 text-sm ${
                          validationResult.isCorrect ? 'border-emerald-400/30 bg-emerald-400/[0.07]' : 'border-amber-400/30 bg-amber-400/[0.07]'
                        }`}
                      >
                        <p className={`flex items-center gap-2 font-semibold ${validationResult.isCorrect ? 'text-emerald-300' : 'text-amber-300'}`}>
                          {validationResult.isCorrect ? <FaCheck className="h-3.5 w-3.5" /> : <FaExclamationTriangle className="h-3.5 w-3.5" />}
                          {validationResult.isCorrect ? 'Correct — that matches the answer key.' : 'Not quite — compare with the answer key.'}
                        </p>
                        <dl className="mt-4 grid gap-2 font-mono text-xs">
                          {[
                            ['ICD-10-CM', validationResult.expectedIcd],
                            ['CPT®', validationResult.expectedCpt],
                            ['HCPCS', validationResult.expectedHcpcs],
                          ].map(([label, value]) => (
                            <div key={label} className="flex justify-between gap-4 border-b border-bone/[0.06] pb-2 last:border-0">
                              <dt className="text-bone/45">{label}</dt>
                              <dd className="text-right text-bone">{value}</dd>
                            </div>
                          ))}
                        </dl>
                        <p className="mt-4 leading-relaxed text-bone/65">{validationResult.rationale}</p>
                        {nextCaseIndex !== null && (
                          <button
                            type="button"
                            onClick={() => setActiveCaseIndex(nextCaseIndex)}
                            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent transition hover:text-bone cursor-pointer"
                          >
                            Next chart <FaArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ============================== CHART PACKS ============================== */}
        <section id="pricing-packs" className="relative py-24 sm:py-32">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-10">
            <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-center">
              <div>
                <SectionLabel index="02">Chart packs</SectionLabel>
                <h2 className="mt-8 text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-bone">
                  <MaskLines lines={['Want more charts?', <>Unlock <span className="font-serif-display text-accent">a pack.</span></>]} />
                </h2>
                <Reveal className="mt-6 max-w-md text-bone/60">
                  Pick a department and difficulty, choose which charts to unlock and pay securely — they open in your Codivia
                  workspace right away.
                </Reveal>
              </div>
              <SceneSlot portrait name="pricing" className="w-full max-w-[11rem] sm:max-w-[13rem] lg:mr-12 lg:w-[15rem] lg:max-w-none" />
            </div>

            <Reveal className="mt-14">
              <PackageBrowser onBuy={handleBuyPack} />
            </Reveal>
          </div>
        </section>

        {/* ============================== OTHER DEPARTMENTS ============================== */}
        <section className="relative pb-24 pt-12 sm:pb-32">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-10">
            <div className="flex flex-col justify-between gap-10 lg:flex-row-reverse lg:items-center">
              <div className="lg:max-w-[38rem]">
                <SectionLabel index="03">Explore</SectionLabel>
                <h2 className="mt-8 text-[clamp(2.2rem,4.4vw,4rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-bone">
                  <MaskLines lines={['Try another', <span className="font-serif-display text-accent">specialty.</span>]} />
                </h2>
                <button
                  type="button"
                  onClick={goToAllSpecialties}
                  className="group mt-6 inline-flex items-center gap-2 text-sm text-bone/60 transition hover:text-bone cursor-pointer"
                >
                  View all {departments.length} specialties on the home page
                  <FaArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
              <SceneSlot portrait name="explore" className="w-full max-w-[11rem] sm:max-w-[13rem] lg:ml-24 lg:w-[15rem] lg:max-w-none" />
            </div>

            <ul className="mt-16 border-b border-bone/10">
              {departments.map((other) => (
                <DepartmentRow
                  key={other.id}
                  dept={other}
                  isCurrent={other.id === dept.id}
                  onOpen={(id) => {
                    window.location.hash = `#/department/${id}`
                  }}
                />
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-bone/10">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 px-5 py-8 text-xs text-bone/40 sm:flex-row sm:px-10">
          <p>© {new Date().getFullYear()} CODIVIA. A product of ThoughtFlows. All rights reserved.</p>
          <button type="button" onClick={onBack} className="inline-flex items-center gap-2 transition hover:text-bone cursor-pointer">
            <FaArrowLeft className="h-2.5 w-2.5" /> Back to home
          </button>
        </div>
      </footer>

      <CursorFollower />

      {/* ============================== CHECKOUT MODAL ============================== */}
      <AnimatePresence>
        {showCheckoutModal && checkoutPackage && (
          <motion.div
            key="checkout"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onClick={() => setShowCheckoutModal(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="checkout-title"
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 20 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              onClick={(event) => event.stopPropagation()}
              className="relative w-full max-w-lg overflow-hidden rounded-[28px] border border-bone/10 bg-[#121110] p-7 text-bone shadow-2xl sm:p-9"
            >
              <button
                type="button"
                onClick={() => setShowCheckoutModal(false)}
                aria-label="Close"
                className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-bone/15 text-bone/70 transition hover:border-bone hover:text-bone cursor-pointer"
              >
                <FaTimes className="h-3.5 w-3.5" />
              </button>

              <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Secure checkout
              </p>
              <h3 id="checkout-title" className="mt-4 pr-10 text-3xl font-semibold tracking-tight">
                Unlock {checkoutPackage.name}
              </h3>
              <p className="mt-2 text-sm text-bone/60">
                Full access to {checkoutPackage.chartCount} practice charts
                {checkoutPackage.accessDays ? ` for ${checkoutPackage.accessDays} days` : ''} in the Codivia coding workspace.
              </p>

              <dl className="my-7 space-y-3 rounded-2xl border border-bone/10 bg-bone/[0.03] p-5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-bone/50">Department</dt>
                  <dd className="text-right font-medium">{checkoutPackage.department?.name || dept.name}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-bone/50">Charts</dt>
                  <dd className="font-medium">{checkoutPackage.chartCount} hospital charts</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-bone/10 pt-3 text-base">
                  <dt className="font-semibold">Total today</dt>
                  <dd className="font-semibold text-accent">{checkoutPackage.formattedPrice}</dd>
                </div>
              </dl>

              <button
                type="button"
                disabled={isCheckoutBusy || paymentsUnavailable || !onCheckout}
                onClick={() => {
                  setShowCheckoutModal(false)
                  onCheckout?.(checkoutPackage)
                }}
                className="w-full rounded-full bg-accent py-4 text-sm font-semibold tracking-wide text-charcoal transition-colors hover:bg-bone disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-accent cursor-pointer"
              >
                {paymentsUnavailable
                  ? 'Online payments opening soon'
                  : isCheckoutBusy
                    ? 'Payment in progress…'
                    : `Pay ${checkoutPackage.formattedPrice} — UPI / Card`}
              </button>
              <button
                type="button"
                onClick={() => setShowCheckoutModal(false)}
                className="mt-3 w-full rounded-full border border-bone/15 py-3 text-sm text-bone/70 transition hover:border-bone/40 hover:text-bone cursor-pointer"
              >
                Keep practising free charts
              </button>
              <p className="mt-5 flex items-center justify-center gap-2 text-[11px] text-bone/35">
                <FaLock className="h-2.5 w-2.5" /> Payments by Razorpay · charts unlock instantly
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
