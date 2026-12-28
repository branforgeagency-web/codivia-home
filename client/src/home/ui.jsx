import { useRef } from 'react'
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion'

const EASE = [0.16, 1, 0.3, 1]

// Fades and lifts its children in when they scroll into view.
export function Reveal({ children, delay = 0, y = 40, className = '', as = 'div' }) {
  const Tag = motion[as]
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-12% 0px' }}
      transition={{ duration: 1.1, ease: EASE, delay }}
    >
      {children}
    </Tag>
  )
}

// Big headline lines that slide up from behind a mask, one after another.
// The trigger sits on the outer wrapper: the lines themselves start clipped (invisible to the
// viewport observer), so they could never trigger their own reveal.
export function MaskLines({ lines, className = '', lineClassName = '', delay = 0, immediate = false }) {
  const trigger = immediate ? { animate: 'shown' } : { whileInView: 'shown', viewport: { once: true, margin: '-8% 0px' } }
  return (
    <motion.span className={`block ${className}`} initial="hidden" {...trigger}>
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
          <motion.span
            className={`block will-change-transform ${lineClassName}`}
            variants={{
              hidden: { y: '110%' },
              shown: { y: '0%', transition: { duration: 1.2, ease: EASE, delay: delay + i * 0.09 } },
            }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </motion.span>
  )
}

function ScrubWord({ children, progress, range }) {
  const opacity = useTransform(progress, range, [0.14, 1])
  return (
    <motion.span style={{ opacity }} className="inline-block mr-[0.24em]">
      {children}
    </motion.span>
  )
}

// A paragraph whose words light up one by one as it scrolls through the screen.
export function ScrubWords({ text, className = '', accentWords = [] }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] })
  const words = text.split(' ')
  return (
    <p ref={ref} className={className}>
      {words.map((word, i) => (
        <ScrubWord key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
          <span className={accentWords.includes(word.replace(/[^\w-]/g, '')) ? 'text-accent' : undefined}>{word}</span>
        </ScrubWord>
      ))}
    </p>
  )
}

// A button that leans toward the cursor.
export function Magnetic({ children, strength = 0.3, className = '' }) {
  const ref = useRef(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const springX = useSpring(x, { stiffness: 220, damping: 18 })
  const springY = useSpring(y, { stiffness: 220, damping: 18 })

  const onMove = (event) => {
    const box = ref.current.getBoundingClientRect()
    x.set((event.clientX - box.left - box.width / 2) * strength)
    y.set((event.clientY - box.top - box.height / 2) * strength)
  }
  const reset = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.div ref={ref} style={{ x: springX, y: springY }} onPointerMove={onMove} onPointerLeave={reset} className={`inline-block ${className}`}>
      {children}
    </motion.div>
  )
}

// An empty box in the layout where the 3D object sits (same aspect ratio as the object):
// landscape for the home tablet, portrait for the department page DNA helix.
export function SceneSlot({ name, className = '', portrait = false }) {
  return <div data-scene-slot={name} aria-hidden="true" className={`${portrait ? 'aspect-[3/4]' : 'aspect-[4.4/3.06]'} ${className}`} />
}

export function SectionLabel({ index, children, className = '' }) {
  return (
    <div className={`flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.28em] text-bone/50 ${className}`}>
      <span className="text-accent">{index}</span>
      <span className="h-px w-10 bg-bone/20" />
      <span>{children}</span>
    </div>
  )
}

export function PillButton({ children, onClick, variant = 'solid', className = '', ...rest }) {
  const styles =
    variant === 'solid'
      ? 'bg-accent text-charcoal hover:bg-bone'
      : 'border border-bone/25 text-bone hover:border-bone hover:bg-bone hover:text-charcoal'
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group inline-flex items-center gap-3 rounded-full px-7 py-4 text-sm font-semibold tracking-wide transition-colors duration-300 cursor-pointer ${styles} ${className}`}
      {...rest}
    >
      {children}
      <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
    </button>
  )
}
