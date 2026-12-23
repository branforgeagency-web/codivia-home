import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { codingOptions, sampleChart } from '../../data/codingDemo.js'
import { totalCharts } from '../../data/departments.js'
import { MaskLines, PillButton, SceneSlot, SectionLabel } from '../ui.jsx'

const STEPS = [
  { key: 'icd', label: 'Primary diagnosis', system: 'ICD-10-CM' },
  { key: 'cpt', label: 'Primary procedure', system: 'CPT®' },
]

function Choice({ option, picked, onPick, locked }) {
  const isPicked = picked?.code === option.code
  const tone = !isPicked ? 'border-bone/12 hover:border-bone/40' : option.correct ? 'border-emerald-400/70 bg-emerald-400/10' : 'border-accent bg-accent/10'
  return (
    <button
      type="button"
      disabled={locked}
      onClick={() => onPick(option)}
      className={`w-full rounded-2xl border px-5 py-4 text-left transition-colors duration-300 disabled:cursor-default cursor-pointer ${tone}`}
    >
      <span className="font-mono text-sm font-semibold text-bone">{option.code}</span>
      <span className="mt-1 block text-sm leading-snug text-bone/55">{option.label.split('—')[1]?.trim()}</span>
    </button>
  )
}

export default function TryCode({ onStartFree }) {
  const [picks, setPicks] = useState({})
  const [stepIndex, setStepIndex] = useState(0)
  const [finished, setFinished] = useState(false)
  const step = STEPS[stepIndex]
  const picked = picks[step.key]
  const isLast = stepIndex === STEPS.length - 1

  const pick = (option) => setPicks((current) => ({ ...current, [step.key]: option }))
  const next = () => (isLast ? setFinished(true) : setStepIndex((i) => i + 1))
  const restart = () => {
    setPicks({})
    setStepIndex(0)
    setFinished(false)
  }

  return (
    <section id="demo" className="relative py-24 sm:py-36">
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10">
        <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-center">
          <div>
            <SectionLabel index="06">Try a code</SectionLabel>
            <h2 className="mt-8 text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-bone">
              <MaskLines lines={['Thirty seconds.', <>One <span className="font-serif-display text-accent">real</span> chart.</>]} />
            </h2>
          </div>
          {/* the 3D tablet sits here */}
          <SceneSlot name="demo" className="w-full max-w-[18rem] sm:max-w-xs lg:mr-8 lg:w-[20rem] lg:max-w-none" />
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          {/* The chart, printed on paper */}
          <motion.article
            initial={{ opacity: 0, y: 50, rotate: -1.5 }}
            whileInView={{ opacity: 1, y: 0, rotate: -0.6 }}
            viewport={{ once: true, margin: '-10% 0px' }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="relative rounded-[28px] bg-[#F6F1EB] p-7 text-charcoal shadow-[0_40px_80px_-20px_rgba(0,0,0,0.7)] sm:p-10"
          >
            <div className="flex items-start justify-between gap-4 border-b border-charcoal/10 pb-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-charcoal/50">{sampleChart.department} · Synthetic case</p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">{sampleChart.title}</h3>
                <p className="mt-1 text-sm text-charcoal/55">{sampleChart.patient}</p>
              </div>
              <span className="shrink-0 rounded-full bg-charcoal px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-bone">No PHI</span>
            </div>
            <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-charcoal/80">
              {sampleChart.narrative.map((line) => {
                const [label, ...rest] = line.split(':')
                return (
                  <p key={line}>
                    <strong className="font-semibold text-charcoal">{label}:</strong>
                    {rest.join(':')}
                  </p>
                )
              })}
            </div>
          </motion.article>

          {/* The coding panel */}
          <div className="rounded-[28px] border border-bone/10 bg-[#121110]/80 p-7 backdrop-blur-xl sm:p-10">
            <div className="flex gap-2">
              {STEPS.map((item, i) => (
                <span key={item.key} className={`h-1 flex-1 rounded-full ${i < stepIndex || finished ? 'bg-emerald-400' : i === stepIndex ? 'bg-accent' : 'bg-bone/10'}`} />
              ))}
            </div>

            <AnimatePresence mode="wait">
              {finished ? (
                <motion.div key="done" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="py-6">
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">Score 2 / 2</p>
                  <p className="mt-4 text-3xl font-semibold tracking-tight text-bone">That&rsquo;s exactly how auditors would code it.</p>
                  <p className="mt-3 text-bone/60">Now try it on {`${totalCharts.toLocaleString('en-IN')}+`} real charts, with a reason for every point.</p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <PillButton onClick={onStartFree}>Start coding free</PillButton>
                    <PillButton variant="ghost" onClick={restart}>
                      Try again
                    </PillButton>
                  </div>
                </motion.div>
              ) : (
                <motion.div key={step.key} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.45 }}>
                  <p className="mt-7 font-mono text-xs uppercase tracking-[0.2em] text-bone/45">
                    Step {stepIndex + 1} · {step.system}
                  </p>
                  <p className="mt-3 text-2xl font-semibold tracking-tight text-bone">Pick the {step.label.toLowerCase()} code</p>
                  <div className="mt-6 space-y-3">
                    {codingOptions[step.key].map((option) => (
                      <Choice key={option.code} option={option} picked={picked} onPick={pick} locked={picked?.correct} />
                    ))}
                  </div>
                  <AnimatePresence>
                    {picked && (
                      <motion.p
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className={`mt-5 overflow-hidden text-sm leading-relaxed ${picked.correct ? 'text-emerald-300' : 'text-accent-bright'}`}
                      >
                        {picked.feedback}
                      </motion.p>
                    )}
                  </AnimatePresence>
                  {picked?.correct && (
                    <PillButton className="mt-6" onClick={next}>
                      {isLast ? 'See my score' : 'Next: procedure code'}
                    </PillButton>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
