import { useCallback, useEffect, useState } from 'react'
import AuthModal from './components/auth/AuthModal.jsx'
import { AUTH_MODE } from './components/auth/authModes.js'
import HomePage from './home/HomePage.jsx'
import { scrollToTarget } from './home/scroll.js'
import { usePublicDepartments } from './hooks/usePublicDepartments.js'
import DepartmentLandingPage from './components/department/DepartmentLandingPage.jsx'
import { useAuth } from './context/AuthContext.jsx'
import { useAsyncAction } from './hooks/useAsyncAction.js'
import { useCheckout } from './features/payment/index.js'

const DEPARTMENT_HASH_PREFIX = '#/department/'

const readDepartmentFromHash = (hash) =>
  hash.startsWith(DEPARTMENT_HASH_PREFIX) ? hash.slice(DEPARTMENT_HASH_PREFIX.length) || null : null

const navigateToHash = (hash) => {
  window.location.hash = hash
  window.scrollTo({ top: 0, behavior: 'smooth' })
}


export default function App() {
  const { user, isAuthenticated, isInitializing, signOut } = useAuth()

  const [hash, setHash] = useState(() => window.location.hash)
  const [authModal, setAuthModal] = useState({ isOpen: false, mode: AUTH_MODE.SIGN_IN })
  const { departments } = usePublicDepartments()
  const [pendingDeptId, setPendingDeptId] = useState(null)
  const [pendingPackage, setPendingPackage] = useState(null) // chosen before signing in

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
    setPendingPackage(null)
  }, [])

  const handleAuthenticated = useCallback(() => {
    setAuthModal((current) => ({ ...current, isOpen: false }))
    if (pendingPackage) return // the purchase continues (effect below)
    // The department they chose, else the first one with charts; none yet = stay on the home page.
    const targetDept = pendingDeptId || departments.find((dept) => dept.chartCount > 0)?.key
    setPendingDeptId(null)
    if (targetDept) navigateToHash(`${DEPARTMENT_HASH_PREFIX}${targetDept}`)
  }, [pendingDeptId, pendingPackage, departments])

  const handleStartFree = useCallback(() => {
    if (isAuthenticated) {
      scrollToTarget('demo')
      return
    }
    openSignUp()
  }, [isAuthenticated, openSignUp])

  const handleSeeHowItWorks = useCallback(() => {
    scrollToTarget('how-it-works')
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

  const requireAuthToBuy = useCallback(
    (pkg) => {
      setPendingPackage(pkg)
      openSignIn()
    },
    [openSignIn]
  )
  const { buy: handleBuyPackage } = useCheckout({ onRequireAuth: requireAuthToBuy })

  // Signed in to buy: carry on with the pack that was chosen.
  useEffect(() => {
    if (!isAuthenticated || !pendingPackage) return
    setPendingPackage(null)
    handleBuyPackage(pendingPackage)
  }, [isAuthenticated, pendingPackage, handleBuyPackage])

  if (activeDeptId) {
    return (
      <DepartmentLandingPage
        deptId={activeDeptId}
        onBack={handleBackToHome}
        onCheckout={handleBuyPackage}
        user={user}
        onSignOut={signOutAction.run}
        isSigningOut={signOutAction.isPending}
      />
    )
  }

  return (
    <>
      <HomePage
        user={user}
        isAuthLoading={isInitializing}
        isSigningOut={signOutAction.isPending}
        onStartFree={handleStartFree}
        onSignIn={openSignIn}
        onSignOut={signOutAction.run}
        onSeeHowItWorks={handleSeeHowItWorks}
        onOpenDepartment={handleOpenDepartment}
        onBuy={handleBuyPackage}
      />

      <AuthModal
        isOpen={authModal.isOpen}
        initialMode={authModal.mode}
        onClose={closeAuthModal}
        onAuthenticated={handleAuthenticated}
        pendingDeptId={pendingDeptId}
      />
    </>
  )
}
