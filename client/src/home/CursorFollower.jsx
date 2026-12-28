import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import { prefersReducedMotion } from './scroll.js'

const INTERACTIVE = 'a, button, [role="button"], input, select, textarea, label, summary, [role="slider"]'

// A small dot that tracks the mouse plus a softer ring that trails behind it.
// Over links and buttons the ring opens up; over anything with data-cursor="Label"
// it turns into a solid orange disc showing that label (e.g. "Play" on the video).
// Only on devices with a real mouse; touch screens and reduced-motion users never see it.
export default function CursorFollower() {
  const [enabled] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReducedMotion(),
  )
  const [visible, setVisible] = useState(false)
  const [mode, setMode] = useState({ kind: 'idle', label: '' })
  const [pressed, setPressed] = useState(false)

  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const dotX = useSpring(x, { stiffness: 1200, damping: 60, mass: 0.2 })
  const dotY = useSpring(y, { stiffness: 1200, damping: 60, mass: 0.2 })
  const ringX = useSpring(x, { stiffness: 260, damping: 26, mass: 0.6 })
  const ringY = useSpring(y, { stiffness: 260, damping: 26, mass: 0.6 })

  useEffect(() => {
    if (!enabled) return undefined

    const onMove = (event) => {
      x.set(event.clientX)
      y.set(event.clientY)
      setVisible(true)
    }
    let lastTarget = null
    const resolve = (target) => {
      if (!target) return
      const labelled = target.closest('[data-cursor]')
      const interactive = target.closest(INTERACTIVE)
      // a plain button inside a labelled area (e.g. the video controls) keeps the normal hover ring
      const buttonInsideLabel = labelled && interactive && labelled !== interactive && labelled.contains(interactive)
      const next =
        labelled && !buttonInsideLabel
          ? { kind: 'label', label: labelled.getAttribute('data-cursor') }
          : { kind: interactive ? 'hover' : 'idle', label: '' }
      setMode((prev) => (prev.kind === next.kind && prev.label === next.label ? prev : next))
    }
    const onOver = (event) => {
      lastTarget = event.target instanceof Element ? event.target : null
      resolve(lastTarget)
    }
    const onLeave = () => setVisible(false)
    const onDown = () => setPressed(true)
    // a click can change the label under the cursor (Play -> Pause), so look again once React has re-rendered
    const onUp = () => {
      setPressed(false)
      setTimeout(() => resolve(lastTarget), 60)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerover', onOver, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerover', onOver)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
    }
  }, [enabled, x, y])

  if (!enabled) return null

  const size = mode.kind === 'label' ? 96 : mode.kind === 'hover' ? 62 : 34
  const isLabel = mode.kind === 'label'

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90]">
      <motion.div
        className="absolute left-0 top-0"
        style={{ x: ringX, y: ringY }}
        animate={{ opacity: visible ? 1 : 0 }}
        transition={{ duration: 0.2 }}
      >
        <motion.div
          // centred with framer's x/y: a Tailwind translate class would be overwritten by the scale animation
          style={{ x: '-50%', y: '-50%' }}
          className={`flex items-center justify-center rounded-full ${
            isLabel ? 'bg-accent shadow-[0_10px_40px_rgba(242,103,34,0.45)]' : 'border border-bone/60 mix-blend-difference'
          }`}
          animate={{
            width: size,
            height: size,
            scale: pressed ? 0.82 : 1,
            backgroundColor: isLabel ? 'rgba(242,103,34,1)' : mode.kind === 'hover' ? 'rgba(245,241,236,0.12)' : 'rgba(245,241,236,0)',
          }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        >
          <AnimatePresence>
            {isLabel && (
              <motion.span
                key={mode.label}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.2 }}
                className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white"
              >
                {mode.label}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>

      <motion.div
        className="absolute left-0 top-0"
        style={{ x: dotX, y: dotY }}
        animate={{ opacity: visible && !isLabel ? 1 : 0, scale: mode.kind === 'hover' ? 0 : 1 }}
        transition={{ duration: 0.2 }}
      >
        <div className="h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
      </motion.div>
    </div>
  )
}
