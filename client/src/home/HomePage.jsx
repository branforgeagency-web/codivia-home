import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { startSmoothScroll } from './scroll.js'
import Nav from './sections/Nav.jsx'
import HeroSection from './sections/HeroSection.jsx'
import Manifesto from './sections/Manifesto.jsx'
import HowItWorks from './sections/HowItWorks.jsx'
import Walkthrough from './sections/Walkthrough.jsx'
import Workspace from './sections/Workspace.jsx'
import Departments from './sections/Departments.jsx'
import TryCode from './sections/TryCode.jsx'
import Pricing from './sections/Pricing.jsx'
import Faq from './sections/Faq.jsx'
import FooterCta from './sections/FooterCta.jsx'
import CursorFollower from './CursorFollower.jsx'
import SceneLayer from './SceneLayer.jsx'
import './home.css'

function Intro({ onDone }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 1500)
    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-end justify-between bg-[#0A0908] p-6 sm:p-10"
      exit={{ clipPath: 'inset(0 0 100% 0)' }}
      transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}
    >
      <div className="overflow-hidden">
        <motion.p
          initial={{ y: '100%' }}
          animate={{ y: '0%' }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="text-[clamp(3rem,10vw,8rem)] font-semibold leading-none tracking-[-0.05em] text-bone"
        >
          CODIVIA<span className="text-accent">.</span>
        </motion.p>
      </div>
      <motion.span
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.3, ease: 'easeInOut' }}
        className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-accent"
      />
    </motion.div>
  )
}

const INTRO_KEY = 'cdv.introSeen'

export default function HomePage({ user, isAuthLoading, isSigningOut, onStartFree, onSignIn, onSignOut, onSeeHowItWorks, onOpenDepartment, onBuy }) {
  // The intro curtain shows once per browser session.
  const [showIntro, setShowIntro] = useState(() => !sessionStorage.getItem(INTRO_KEY))

  useEffect(() => startSmoothScroll(), [])

  const finishIntro = () => {
    sessionStorage.setItem(INTRO_KEY, '1')
    setShowIntro(false)
  }

  return (
    <div className="home-page relative min-h-screen overflow-x-clip">
      <SceneLayer />
      <div className="home-vignette" aria-hidden="true" />
      <div className="home-grain" aria-hidden="true" />

      <Nav user={user} isAuthLoading={isAuthLoading} isSigningOut={isSigningOut} onStartFree={onStartFree} onSignIn={onSignIn} onSignOut={onSignOut} />

      <main className="relative z-10">
        <HeroSection onStartFree={onStartFree} onSeeHowItWorks={onSeeHowItWorks} />
        <Manifesto />
        <HowItWorks />
        <Walkthrough />
        <Workspace />
        <Departments onOpenDepartment={onOpenDepartment} />
        <TryCode onStartFree={onStartFree} />
        <Pricing onBuy={onBuy} />
        <Faq />
      </main>
      <div className="relative z-10">
        <FooterCta onStartFree={onStartFree} />
      </div>

      <CursorFollower />
      <AnimatePresence>{showIntro && <Intro key="intro" onDone={finishIntro} />}</AnimatePresence>
    </div>
  )
}
