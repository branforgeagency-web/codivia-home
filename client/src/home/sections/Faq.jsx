import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { faqs } from '../../data/faqs.js'
import { MaskLines, SceneSlot, SectionLabel } from '../ui.jsx'

export default function Faq() {
  const [open, setOpen] = useState(0)

  return (
    <section id="faq" className="relative py-24 sm:py-36">
      <div className="relative z-10 mx-auto grid max-w-[1440px] gap-12 px-5 sm:px-10 lg:grid-cols-[1fr_1.4fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <SectionLabel index="08">Questions</SectionLabel>
          <h2 className="mt-8 text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-bone">
            <MaskLines lines={['Good to', <><span className="font-serif-display text-accent">know.</span></>]} />
          </h2>
          {/* the 3D tablet sits here (desktop only: on phones the questions come first) */}
          <SceneSlot name="faq" className="mt-10 hidden w-full max-w-sm lg:block" />
        </div>

        <div className="border-b border-bone/10">
          {faqs.map((item, i) => {
            const isOpen = open === i
            return (
              <div key={item.q} className="border-t border-bone/10">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  className="group flex w-full items-center justify-between gap-6 py-7 text-left cursor-pointer"
                >
                  <span className={`text-lg font-medium tracking-tight transition-colors sm:text-2xl ${isOpen ? 'text-bone' : 'text-bone/70 group-hover:text-bone'}`}>
                    {item.q}
                  </span>
                  <span className={`relative h-9 w-9 shrink-0 rounded-full border transition-colors ${isOpen ? 'border-accent bg-accent' : 'border-bone/20'}`}>
                    <span className={`absolute left-1/2 top-1/2 h-px w-3.5 -translate-x-1/2 ${isOpen ? 'bg-charcoal' : 'bg-bone'}`} />
                    <span className={`absolute left-1/2 top-1/2 h-3.5 w-px -translate-y-1/2 transition-transform duration-300 ${isOpen ? 'scale-y-0 bg-charcoal' : 'bg-bone'}`} />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-2xl pb-8 text-base leading-relaxed text-bone/60">{item.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
