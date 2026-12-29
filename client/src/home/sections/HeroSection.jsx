import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { MaskLines, Magnetic, PillButton, SceneSlot } from '../ui.jsx'
import { totalCharts } from '../../data/departments.js'
import { usePublicDepartments } from '../../hooks/usePublicDepartments.js'

const tickerOf = (totalDepartments) => [
  `${totalCharts.toLocaleString('en-IN')}+ de-identified charts`,
  `${totalDepartments} clinical departments`,
  'ICD-10-CM',
  'CPT®',
  'HCPCS',
  'ICD-10-PCS',
  'MS-DRG',
  'Human auditor review',
]

export default function HeroSection({ onStartFree, onSeeHowItWorks }) {
  const { totalDepartments } = usePublicDepartments()
  const ticker = tickerOf(totalDepartments)
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '30%'])
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  return (
    <section id="hero" ref={ref} className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden pt-24">
      <div className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-10 px-5 py-10 sm:px-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <motion.div style={{ y, opacity: fade }}>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.9 }}
            className="mb-6 inline-flex items-center gap-3 rounded-full border border-bone/15 bg-bone/[0.04] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.25em] text-bone/70 backdrop-blur"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            Medical coding practice platform
          </motion.p>

          <h1 className="text-[clamp(3rem,6.6vw,7rem)] font-semibold leading-[0.9] tracking-[-0.045em] text-bone">
            <MaskLines
              immediate
              delay={0.35}
              lines={[
                'Code real',
                'charts.',
                <>
                  Get <span className="font-serif-display text-accent">hired.</span>
                </>,
              ]}
            />
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 1 }}
            className="mt-8 max-w-md text-base leading-relaxed text-bone/65 sm:text-lg"
          >
            Practise on authentic, de-identified hospital charts inside a real EHR workspace. Every code is scored with a
            reason — then reviewed by a human auditor.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.05, duration: 1 }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <Magnetic>
              <PillButton onClick={onStartFree}>Start coding free</PillButton>
            </Magnetic>
            <PillButton variant="ghost" onClick={onSeeHowItWorks}>
              See how it works
            </PillButton>
          </motion.div>
        </motion.div>

        {/* the 3D tablet sits here */}
        <SceneSlot name="hero" className="order-first mx-auto w-full max-w-[22rem] sm:max-w-md lg:order-none lg:ml-auto lg:mr-0 lg:max-w-[34rem]" />
      </div>

      {/* moving ticker */}
      <div className="relative z-10 border-y border-bone/10 bg-[#0A0908]/40 py-4 backdrop-blur-sm">
        <div className="flex w-max animate-marquee gap-12 whitespace-nowrap font-mono text-xs uppercase tracking-[0.25em] text-bone/45">
          {[...ticker, ...ticker].map((item, i) => (
            <span key={i} className="flex items-center gap-12">
              {item}
              <span className="h-1 w-1 rounded-full bg-accent" />
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
