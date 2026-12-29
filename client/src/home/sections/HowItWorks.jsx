import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MaskLines, Reveal, SceneSlot, SectionLabel } from '../ui.jsx'

const STEPS = [
  {
    title: 'Pick a department',
    body: 'Cardiology, orthopedics, emergency, radiology and more. Each track is a queue of real-format charts, from beginner to advanced.',
    tags: ['Every department', 'Beginner → Advanced'],
  },
  {
    title: 'Code inside a real EHR',
    body: 'Chart review, notes, results, orders. Read the documentation and code it step by step — E/M, CPT, HCPCS, ICD-10-CM, modifiers, and ICD-10-PCS with MS-DRG for inpatient.',
    tags: ['Epic-style workspace', 'Live claim edits'],
  },
  {
    title: 'Scored on every check',
    body: 'Submit and get a score built from individual checks, each with the reason you won or lost the point. No guessing what went wrong.',
    tags: ['One point per check', 'Reason for every point'],
  },
  {
    title: 'Audited, certified, hired',
    body: 'A human auditor reviews your submission, flags findings and answers your appeals. Build your certificate and resume as your accuracy grows.',
    tags: ['Human auditor', 'Certificate & resume'],
  },
]

export default function HowItWorks() {
  const [active, setActive] = useState(0)

  return (
    <section id="how-it-works" className="relative py-24 sm:py-36">
      <div className="relative z-10 mx-auto grid max-w-[1440px] gap-16 px-5 sm:px-10 lg:grid-cols-[1fr_1.15fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <SectionLabel index="02">How it works</SectionLabel>
          <h2 className="mt-8 text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-bone">
            <MaskLines lines={['From chart', <>to <span className="font-serif-display text-accent">career</span>,</>, 'in four steps.']} />
          </h2>
          <div className="mt-8 hidden items-end gap-4 lg:flex">
            <div className="relative h-[4.5rem] w-[5.5rem] overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={active}
                  initial={{ y: '100%' }}
                  animate={{ y: '0%' }}
                  exit={{ y: '-100%' }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 font-mono text-[4.5rem] font-light leading-none text-accent"
                >
                  0{active + 1}
                </motion.span>
              </AnimatePresence>
            </div>
            <span className="mb-2 font-mono text-sm text-bone/40">/ 0{STEPS.length}</span>
          </div>
          {/* the 3D tablet sits here */}
          <SceneSlot name="how" className="mt-8 w-full max-w-sm lg:w-[min(24rem,calc((100vh_-_29rem)_*_1.44))] lg:max-w-none" />
        </div>

        <ol className="flex flex-col">
          {STEPS.map((step, i) => (
            <motion.li
              key={step.title}
              onViewportEnter={() => setActive(i)}
              viewport={{ margin: '-45% 0px -45% 0px' }}
              className="group border-t border-bone/10 py-12 sm:py-16 last:border-b"
            >
              <Reveal>
                <div className="flex items-baseline gap-5">
                  <span className={`font-mono text-sm transition-colors duration-500 ${active === i ? 'text-accent' : 'text-bone/30'}`}>0{i + 1}</span>
                  <h3 className={`text-3xl font-semibold tracking-[-0.03em] transition-colors duration-500 sm:text-5xl ${active === i ? 'text-bone' : 'text-bone/40'}`}>
                    {step.title}
                  </h3>
                </div>
                <p className="mt-6 max-w-xl pl-10 text-base leading-relaxed text-bone/60 sm:text-lg">{step.body}</p>
                <div className="mt-6 flex flex-wrap gap-2 pl-10">
                  {step.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-bone/15 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-bone/55">
                      {tag}
                    </span>
                  ))}
                </div>
              </Reveal>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  )
}
