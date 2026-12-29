import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import CodiviaLogo from '../../components/ui/CodiviaLogo.jsx'
import { VERIFY_CERTIFICATE_PATH } from '../../config/paths.js'
import { scrollToTarget } from '../scroll.js'

export const NAV_LINKS = [
  { id: 'how-it-works', label: 'How it works' },
  { id: 'departments', label: 'Departments' },
  { id: 'demo', label: 'Try a code' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faq', label: 'FAQ' },
]

export default function Nav({ user, isAuthLoading, isSigningOut, onStartFree, onSignIn, onSignOut }) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const go = (id) => {
    setMenuOpen(false)
    scrollToTarget(id)
  }

  const account = isAuthLoading ? (
    <span className="h-10 w-28 rounded-full bg-bone/10 animate-pulse" />
  ) : user ? (
    <div className="flex items-center gap-3">
      <span className="hidden sm:inline text-sm text-bone/70">Hi, {user.name?.split(' ')[0] || 'Coder'}</span>
      <button
        type="button"
        onClick={onSignOut}
        disabled={isSigningOut}
        className="rounded-full border border-bone/20 px-5 py-2.5 text-sm font-medium text-bone transition hover:border-bone disabled:opacity-50 cursor-pointer"
      >
        {isSigningOut ? 'Signing out…' : 'Sign out'}
      </button>
    </div>
  ) : (
    <div className="flex items-center gap-2">
      <button type="button" onClick={onSignIn} className="hidden sm:inline px-4 py-2.5 text-sm font-medium text-bone/80 hover:text-bone cursor-pointer">
        Sign in
      </button>
      <button
        type="button"
        onClick={onStartFree}
        className="rounded-full bg-bone px-5 py-2.5 text-sm font-semibold text-charcoal transition hover:bg-accent cursor-pointer"
      >
        Start free
      </button>
    </div>
  )

  return (
    <>
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          scrolled ? 'bg-[#0A0908]/70 backdrop-blur-xl border-b border-bone/[0.06]' : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-5 sm:px-10">
          <button type="button" onClick={() => go('hero')} className="cursor-pointer" aria-label="Codivia home">
            <CodiviaLogo variant="compact" theme="dark" height={30} showTagline={false} />
          </button>

          <nav className="hidden xl:flex items-center gap-1 rounded-full border border-bone/10 bg-bone/[0.03] px-2 py-1.5 backdrop-blur">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => go(link.id)}
                className="rounded-full px-4 py-2 text-[13px] font-medium text-bone/70 transition hover:bg-bone/10 hover:text-bone cursor-pointer"
              >
                {link.label}
              </button>
            ))}
            <a
              href={VERIFY_CERTIFICATE_PATH}
              className="whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-medium text-bone/70 transition hover:bg-bone/10 hover:text-bone"
            >
              Verify certificate
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {account}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="xl:hidden flex h-10 w-10 flex-col items-center justify-center gap-1.5 rounded-full border border-bone/20 cursor-pointer"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              <span className={`h-px w-4 bg-bone transition ${menuOpen ? 'translate-y-[3.5px] rotate-45' : ''}`} />
              <span className={`h-px w-4 bg-bone transition ${menuOpen ? '-translate-y-[3.5px] -rotate-45' : ''}`} />
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-end bg-[#0A0908] px-6 pb-14 xl:hidden"
          >
            {NAV_LINKS.map((link, i) => (
              <motion.button
                key={link.id}
                type="button"
                onClick={() => go(link.id)}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.25 + i * 0.06, duration: 0.6 }}
                className="flex items-baseline gap-4 border-b border-bone/10 py-4 text-left text-4xl font-semibold tracking-tight text-bone cursor-pointer"
              >
                <span className="font-mono text-xs text-accent">0{i + 1}</span>
                {link.label}
              </motion.button>
            ))}
            <motion.a
              href={VERIFY_CERTIFICATE_PATH}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.25 + NAV_LINKS.length * 0.06, duration: 0.6 }}
              className="flex items-baseline gap-4 border-b border-bone/10 py-4 text-left text-4xl font-semibold tracking-tight text-bone"
            >
              <span className="font-mono text-xs text-accent">0{NAV_LINKS.length + 1}</span>
              Verify certificate
            </motion.a>
            {!user && (
              <button type="button" onClick={() => { setMenuOpen(false); onSignIn() }} className="mt-8 text-left text-bone/60 cursor-pointer">
                Already a member? <span className="text-bone underline">Sign in</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
