import { useCallback, useEffect, useState } from 'react'
import AuthModal from './components/auth/AuthModal.jsx'
import { AUTH_MODE } from './components/auth/authModes.js'
import Navbar from './components/sections/Navbar.jsx'
import NewHeroBanner from './components/sections/NewHeroBanner.jsx'
import Hero from './components/sections/Hero.jsx'
import StatCounter from './components/sections/StatCounter.jsx'
import HowCodiviaWorks from './components/sections/HowCodiviaWorks.jsx'
import DepartmentsMatrix from './components/sections/DepartmentsMatrix.jsx'
import JourneyTimeline from './components/sections/JourneyTimeline.jsx'
import CodingTeaser from './components/sections/CodingTeaser.jsx'
import PricingGate from './components/sections/PricingGate.jsx'
import TrustFAQ from './components/sections/TrustFAQ.jsx'
import Footer from './components/sections/Footer.jsx'
import DepartmentLandingPage from './components/department/DepartmentLandingPage.jsx'
import { useAuth } from './context/AuthContext.jsx'
import { useAsyncAction } from './hooks/useAsyncAction.js'
import { startEnrolmentPayment, PAYMENT_OUTCOME } from './lib/razorpay.js'

const DEPARTMENT_HASH_PREFIX = '#/department/'
const DEFAULT_DEPARTMENT_ID = 'cardiology'

const readDepartmentFromHash = (hash) =>
  hash.startsWith(DEPARTMENT_HASH_PREFIX) ? hash.slice(DEPARTMENT_HASH_PREFIX.length) || null : null

const navigateToHash = (hash) => {
  window.location.hash = hash
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const scrollToElement = (element) => element?.scrollIntoView({ behavior: 'smooth', block: 'start' })

export default function App() {
  const { user, isAuthenticated, isInitializing, signOut, refreshUser } = useAuth()

  const [hash, setHash] = useState(() => window.location.hash)
  const [authModal, setAuthModal] = useState({ isOpen: false, mode: AUTH_MODE.SIGN_IN })
  const [pendingDeptId, setPendingDeptId] = useState(null)

  useEffect(() => {
    const handleHashChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const activeDeptId = isAuthenticated ? readDepartmentFromHash(hash) : null

  const openAuthModal = useCallback((mode = AUTH_MODE.SIGN_IN) => setAuthModal({ isOpen: true, mode }), [])
  const openSignIn = useCallback(() => openAuthModal(AUTH_MODE.SIGN_IN), [openAuthModal])
  const openSignUp = useCallback(() => openAuthModal(AUTH_MODE.SIGN_UP), [openAuthModal])

  const closeAuthModal = useCallback(() => {
    setAuthModal((current) => ({ ...current, isOpen: false }))
    setPendingDeptId(null)
  }, [])

  const handleAuthenticated = useCallback(() => {
    setAuthModal((current) => ({ ...current, isOpen: false }))
    const targetDept = pendingDeptId || DEFAULT_DEPARTMENT_ID
    setPendingDeptId(null)
    navigateToHash(`${DEPARTMENT_HASH_PREFIX}${targetDept}`)
  }, [pendingDeptId])

  const handleStartFree = useCallback(() => {
    if (isAuthenticated) {
      scrollToElement(document.getElementById('demo'))
      return
    }
    openSignUp()
  }, [isAuthenticated, openSignUp])

  const handleSeeHowItWorks = useCallback(() => {
    scrollToElement(document.getElementById('how-it-works') || document.getElementById('journey'))
  }, [])

  const handleOpenDepartment = useCallback(
    (deptId) => {
      if (isAuthenticated) {
        navigateToHash(`${DEPARTMENT_HASH_PREFIX}${deptId}`)
        return
      }
      setPendingDeptId(deptId)
      openSignIn()
    },
    [isAuthenticated, openSignIn]
  )

  const signOutAction = useAsyncAction(async () => {
    await signOut()
    navigateToHash('')
  })

  const handleBackToHome = useCallback(() => navigateToHash(''), [])

  const paymentAction = useAsyncAction(async () => {
    const { outcome } = await startEnrolmentPayment({ user })
    if (outcome === PAYMENT_OUTCOME.SUCCESS) {
      await refreshUser()
      window.alert('Payment confirmed! Your Codivia Coding Studio EHR Workspace access is now unlocked.')
    }
  })

  const handlePay = useCallback(async () => {
    if (!isAuthenticated) {
      openSignIn()
      return
    }
    const result = await paymentAction.run()
    if (result.error) {
      window.alert(result.error.message || 'Something went wrong starting payment. Please try again.')
    }
  }, [isAuthenticated, openSignIn, paymentAction])

  if (activeDeptId) {
    return (
      <DepartmentLandingPage
        deptId={activeDeptId}
        onBack={handleBackToHome}
        onCheckout={handlePay}
        user={user}
        onSignOut={signOutAction.run}
        isSigningOut={signOutAction.isPending}
      />
    )
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <Navbar
        user={user}
        isAuthLoading={isInitializing}
        onStartFree={handleStartFree}
        onSignIn={openSignIn}
        onSignOut={signOutAction.run}
        isSigningOut={signOutAction.isPending}
      />

      <AuthModal
        isOpen={authModal.isOpen}
        initialMode={authModal.mode}
        onClose={closeAuthModal}
        onAuthenticated={handleAuthenticated}
        pendingDeptId={pendingDeptId}
      />

      <div id="hero-section">
        <NewHeroBanner onStartFree={handleStartFree} onSeeHowItWorks={handleSeeHowItWorks} onSignIn={openSignIn} />
      </div>

      <HowCodiviaWorks />
      <Hero onStartFree={handleStartFree} onSeeHowItWorks={handleSeeHowItWorks} />
      <StatCounter />
      <DepartmentsMatrix onOpenDepartmentPage={handleOpenDepartment} />
      <JourneyTimeline />
      <CodingTeaser onStartFree={handleStartFree} onSignIn={openSignIn} />
      <PricingGate onPay={handlePay} isPaying={paymentAction.isPending} />
      <TrustFAQ />
      <Footer />
    </div>
  )
}
