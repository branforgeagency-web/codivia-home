import { useMemo, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import { FaArrowRight } from 'react-icons/fa'
import { usePublicDepartments } from '../../hooks/usePublicDepartments.js'
import { toDepartmentView } from '../../utils/departmentView.js'
import { departmentIcon } from '../../utils/departmentIcon.js'
import { MaskLines, Reveal, SceneSlot, SectionLabel } from '../ui.jsx'

// One department row. Shared with the department page, where the open department is shown
// highlighted (the hover look, kept on) and is not clickable. Without charts yet: "Coming soon", dimmed, not clickable.
export function DepartmentRow({ dept, onOpen, onHover = () => {}, isCurrent = false }) {
  const Icon = departmentIcon(dept)
  // For the current department, hover-only styles become permanent. Tailwind only sees class names
  // written out in full, so the plain versions are listed here:
  // scale-y-100 text-charcoal/60 translate-x-3 text-charcoal border-charcoal/25 text-charcoal/70 border-charcoal bg-charcoal text-accent -rotate-45
  const isSoon = !isCurrent && !(dept.charts > 0)
  const hv = (classes) => (isCurrent ? classes.replace(/group-hover:/g, '') : isSoon ? classes.replace(/group-hover:\S+/g, '') : classes)
  return (
    <motion.li
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-5% 0px' }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <button
        type="button"
        disabled={isSoon}
        onClick={() => !isCurrent && onOpen(dept.id)}
        onPointerEnter={() => onHover(dept)}
        onPointerLeave={() => onHover(null)}
        onFocus={() => onHover(dept)}
        onBlur={() => onHover(null)}
        aria-current={isCurrent ? 'page' : undefined}
        className={`group relative grid w-full grid-cols-[2.5rem_1fr_auto] items-center gap-4 overflow-hidden border-t border-bone/10 py-6 text-left transition-[padding] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:grid-cols-[4rem_1fr_14rem_8rem_3rem] sm:py-7 ${
          isCurrent ? 'cursor-default px-4 sm:px-8' : isSoon ? 'cursor-default opacity-50' : 'hover:px-4 focus-visible:px-4 sm:hover:px-8 sm:focus-visible:px-8 cursor-pointer'
        }`}
      >
        <span className={hv('absolute inset-0 origin-bottom scale-y-0 bg-accent transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100')} />
        <span className={hv('relative font-mono text-xs text-bone/40 transition-colors group-hover:text-charcoal/60')}>{dept.index}</span>
        <span className={hv('relative flex items-center gap-4 text-2xl font-semibold tracking-[-0.03em] text-bone transition-all duration-500 group-hover:translate-x-3 group-hover:text-charcoal sm:gap-5 sm:text-4xl')}>
          <span className={hv('flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-bone/15 text-accent transition-colors duration-500 group-hover:border-charcoal/25 group-hover:text-charcoal sm:h-12 sm:w-12')}>
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
          </span>
          {dept.name}
        </span>
        <span className={hv('relative hidden font-mono text-[11px] uppercase tracking-wider text-bone/45 transition-colors group-hover:text-charcoal/70 sm:block')}>
          {isCurrent ? 'You are here' : [dept.icd, dept.cpt].filter((value) => value && value !== '—').join(' · ') || 'ICD-10-CM · CPT'}
        </span>
        <span className={hv('relative text-right font-mono text-sm text-bone/70 transition-colors group-hover:text-charcoal')}>
          {isSoon ? (
            <span className="text-xs">Coming soon</span>
          ) : (
            <>
              {Number(dept.charts || 0).toLocaleString('en-IN')} <span className="hidden sm:inline">{Number(dept.charts) === 1 ? 'chart' : 'charts'}</span>
            </>
          )}
        </span>
        {!isSoon && (
          <span className={hv('relative hidden h-11 w-11 items-center justify-center justify-self-end rounded-full border border-bone/20 text-bone/60 transition-all duration-500 group-hover:border-charcoal group-hover:bg-charcoal group-hover:text-accent sm:flex')}>
            <FaArrowRight className={hv('h-3.5 w-3.5 transition-transform duration-500 group-hover:-rotate-45')} aria-hidden="true" />
          </span>
        )}
      </button>
    </motion.li>
  )
}

export default function Departments({ onOpenDepartment }) {
  const { departments, isLoading, isError, reload } = usePublicDepartments()
  const list = useMemo(() => departments.map(toDepartmentView), [departments])
  const [hovered, setHovered] = useState(null)

  // Floating preview that follows the cursor.
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const springX = useSpring(x, { stiffness: 160, damping: 22 })
  const springY = useSpring(y, { stiffness: 160, damping: 22 })

  return (
    <section
      id="departments"
      className="relative py-24 sm:py-36"
      onPointerMove={(event) => {
        x.set(event.clientX)
        y.set(event.clientY)
      }}
    >
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10">
        <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-center">
          <div>
            <SectionLabel index="05">Departments</SectionLabel>
            <h2 className="mt-8 text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-bone">
              <MaskLines lines={['Choose your', <><span className="font-serif-display text-accent">specialty.</span></>]} />
            </h2>
            <Reveal className="mt-6 max-w-sm text-bone/60">
              Every department is its own chart queue with its own code ranges. Open one to try it and start coding.
            </Reveal>
          </div>
          {/* the 3D tablet sits here */}
          <SceneSlot name="departments" className="w-full max-w-xs sm:max-w-sm lg:mr-8 lg:w-[26rem] lg:max-w-none" />
        </div>

        <ul className="mt-16 border-b border-bone/10">
          {isLoading &&
            Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="flex items-center gap-6 border-t border-bone/10 py-8">
                <span className="h-3 w-8 rounded bg-bone/10 animate-pulse" />
                <span className="h-7 w-64 rounded bg-bone/10 animate-pulse" />
              </li>
            ))}
          {isError && (
            <li className="border-t border-bone/10 py-10 text-bone/60">
              Couldn&rsquo;t load departments.{' '}
              <button type="button" onClick={reload} className="font-semibold text-accent underline cursor-pointer">
                Try again
              </button>
            </li>
          )}
          {list.map((dept) => (
            <DepartmentRow key={dept.id} dept={dept} onOpen={onOpenDepartment} onHover={setHovered} />
          ))}
        </ul>
      </div>

      <AnimatePresence>
        {hovered?.imageUrl && (
          <motion.div
            key={hovered.id}
            style={{ left: springX, top: springY, x: '-50%', y: '-115%' }}
            initial={{ opacity: 0, scale: 0.7, rotate: -6 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed z-30 hidden h-56 w-72 overflow-hidden rounded-2xl shadow-2xl shadow-black/60 lg:block"
          >
            <img src={hovered.imageUrl} alt="" className="h-full w-full object-cover" />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
