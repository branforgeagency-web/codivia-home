import { useRef } from 'react'
import { motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion'
import { prefersReducedMotion } from '../scroll.js'
import AnimatedCounter from '../../components/ui/AnimatedCounter.jsx'
import { totalCharts } from '../../data/departments.js'
import { usePublicDepartments } from '../../hooks/usePublicDepartments.js'
import { MaskLines, SceneSlot, SectionLabel } from '../ui.jsx'

const statsOf = (totalDepartments) => [
  { value: totalCharts, suffix: '+', label: 'De-identified practice charts' },
  { value: totalDepartments, suffix: '', label: 'Clinical departments' },
  { value: 5, suffix: '', label: 'Coding systems — ICD-10-CM, CPT, HCPCS, PCS, MS-DRG' },
  { value: 92, suffix: '%', label: 'Coders placement-ready within 90 days' },
]

// The laptop tilts up, grows and settles as the section scrolls through: the "product reveal".
export default function Workspace() {
  const { totalDepartments } = usePublicDepartments()
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const rotateX = useTransform(scrollYProgress, [0.05, 0.45], [32, 0])
  const scale = useTransform(scrollYProgress, [0.05, 0.45], [0.72, 1])
  const y = useTransform(scrollYProgress, [0.05, 0.45, 1], ['18%', '0%', '-10%'])
  const glow = useTransform(scrollYProgress, [0.2, 0.5], [0, 0.55])

  // Mouse tilt: the laptop leans toward the pointer, a light glare slides over the screen,
  // and the contact shadow and orange glow drift the other way.
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const hover = useMotionValue(0)
  const spring = { stiffness: 140, damping: 18, mass: 0.6 }
  const tiltX = useSpring(useTransform(my, [-0.5, 0.5], [9, -9]), spring)
  const tiltY = useSpring(useTransform(mx, [-0.5, 0.5], [-13, 13]), spring)
  const shadowX = useSpring(useTransform(mx, [-0.5, 0.5], [28, -28]), spring)
  const glowX = useSpring(useTransform(mx, [-0.5, 0.5], [-120, 120]), spring)
  const glareX = useSpring(useTransform(mx, [-0.5, 0.5], [10, 90]), spring)
  const glareY = useSpring(useTransform(my, [-0.5, 0.5], [0, 80]), spring)
  const glareOpacity = useSpring(useTransform(hover, [0, 1], [0.35, 1]), spring)
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.55), rgba(255,255,255,0.12) 28%, transparent 55%)`

  const onPointerMove = (event) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion()) return
    const box = event.currentTarget.getBoundingClientRect()
    mx.set((event.clientX - box.left) / box.width - 0.5)
    my.set((event.clientY - box.top) / box.height - 0.5)
    hover.set(1)
  }
  const onPointerLeave = () => {
    mx.set(0)
    my.set(0)
    hover.set(0)
  }

  return (
    <section id="workspace" ref={ref} className="relative overflow-hidden py-24 sm:py-36">
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10">
        <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-center">
          <div>
            <SectionLabel index="04">The workspace</SectionLabel>
            <h2 className="mt-8 text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-bone">
              <MaskLines lines={['The same screens', <>you&rsquo;ll use <span className="font-serif-display text-accent">on the job.</span></>]} />
            </h2>
            <p className="mt-6 max-w-sm text-bone/60">
              Chart review, notes, the coding panel, claim edits and physician queries — laid out like the hospital systems
              employers use.
            </p>
          </div>
          {/* the 3D tablet sits here */}
          <SceneSlot name="workspace" className="w-full max-w-[18rem] sm:max-w-xs lg:mr-8 lg:w-[22rem] lg:max-w-none" />
        </div>

        <div className="relative mt-16 [perspective:1600px]" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
          <motion.div
            style={{ opacity: glow, x: glowX }}
            className="pointer-events-none absolute left-1/2 top-1/2 h-[60%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent blur-[120px]"
          />
          <motion.div style={{ rotateX, scale, y, transformOrigin: 'center bottom' }} className="relative mx-auto w-full max-w-[44rem]">
            {/* soft contact shadow under the laptop (the clean PNG has its white floor reflection cut away) */}
            <motion.div style={{ x: shadowX }} className="absolute inset-x-[6%] -bottom-[3%] h-[8%] rounded-[50%] bg-black/90 blur-2xl" />
            <motion.div style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 1400 }} className="relative">
              <img
                src="/codivia-laptop-clean.png"
                alt="The Codivia coding workspace on a laptop"
                loading="lazy"
                draggable="false"
                className="relative w-full select-none"
              />
              {/* the screen area of the picture: glare that follows the mouse, and a one-off light sweep */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: 'polygon(30.6% 7.6%, 91.2% 7.6%, 89.4% 76.6%, 27.4% 76.6%)' }}
              >
                <motion.div className="absolute inset-0 mix-blend-soft-light" style={{ backgroundImage: glare, opacity: glareOpacity }} />
                <motion.div
                  className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent mix-blend-overlay"
                  initial={{ x: '0%' }}
                  whileInView={{ x: '520%' }}
                  viewport={{ once: true, margin: '-25% 0px' }}
                  transition={{ duration: 1.8, ease: [0.65, 0, 0.35, 1], delay: 0.5 }}
                />
              </div>
            </motion.div>
          </motion.div>
        </div>

        <div className="mt-20 grid grid-cols-2 border-t border-bone/10 lg:grid-cols-4">
          {statsOf(totalDepartments).map((stat, i) => (
            <div key={stat.label} className={`py-8 pr-6 ${i > 0 ? 'lg:border-l lg:pl-8' : ''} ${i % 2 ? 'border-l pl-6 lg:pl-8' : ''} border-bone/10`}>
              <div className={`text-4xl font-semibold tracking-tight sm:text-6xl ${i === 0 ? 'text-accent' : 'text-bone'}`}>
                <AnimatedCounter value={stat.value} suffix={stat.suffix} />
              </div>
              <p className="mt-3 max-w-[22ch] text-sm leading-snug text-bone/50">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
