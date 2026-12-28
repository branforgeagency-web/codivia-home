import Lenis from 'lenis'

// Shared, mutable scroll state read every frame by the 3D scene (no React re-renders).
export const scrollState = { y: 0, progress: 0, velocity: 0 }

let lenis = null
let lockCount = 0

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const readScroll = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight
  scrollState.y = window.scrollY
  scrollState.progress = max > 0 ? window.scrollY / max : 0
}

// Smooth (inertial) scrolling for the home page. Returns a cleanup function.
export function startSmoothScroll() {
  readScroll()

  if (prefersReducedMotion()) {
    window.addEventListener('scroll', readScroll, { passive: true })
    return () => window.removeEventListener('scroll', readScroll)
  }

  document.documentElement.classList.add('has-smooth-scroll')
  lenis = new Lenis({ duration: 1.2, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true })
  lenis.on('scroll', (event) => {
    scrollState.velocity = event.velocity
    readScroll()
  })
  if (lockCount > 0) lenis.stop()

  let frame = requestAnimationFrame(function loop(time) {
    lenis?.raf(time)
    frame = requestAnimationFrame(loop)
  })

  return () => {
    cancelAnimationFrame(frame)
    lenis?.destroy()
    lenis = null
    document.documentElement.classList.remove('has-smooth-scroll')
  }
}

// Modals call these so the page behind them stops scrolling (and their own lists scroll natively).
export function lockSmoothScroll() {
  lockCount += 1
  lenis?.stop()
}

export function unlockSmoothScroll() {
  lockCount = Math.max(0, lockCount - 1)
  if (lockCount === 0) lenis?.start()
}

export function scrollToTarget(target, offset = 0) {
  const element = typeof target === 'string' ? document.getElementById(target) : target
  if (!element) return
  if (lenis) lenis.scrollTo(element, { offset })
  else element.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
}

// Jump to the top of the page (used when one page swaps its content, e.g. another department).
export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true })
  else window.scrollTo(0, 0)
}
