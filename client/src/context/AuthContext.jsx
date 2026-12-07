import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authService } from '../api/services/authService.js'
import { tokenStore } from '../api/tokenStore.js'

export const AUTH_STATUS = Object.freeze({
  LOADING: 'loading',
  AUTHENTICATED: 'authenticated',
  UNAUTHENTICATED: 'unauthenticated',
})

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(() =>
    tokenStore.hasSessionHint() ? AUTH_STATUS.LOADING : AUTH_STATUS.UNAUTHENTICATED
  )

  const applyUser = useCallback((nextUser) => {
    setUser(nextUser)
    setStatus(nextUser ? AUTH_STATUS.AUTHENTICATED : AUTH_STATUS.UNAUTHENTICATED)
    return nextUser
  }, [])

  useEffect(() => {
    tokenStore.removeLegacyStorage()
    let cancelled = false

    authService
      .restoreSession()
      .then((restoredUser) => !cancelled && applyUser(restoredUser))
      .catch(() => !cancelled && applyUser(null))

    const unsubscribe = tokenStore.onClear(() => applyUser(null))
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [applyUser])

  const signIn = useCallback((credentials) => authService.login(credentials).then(applyUser), [applyUser])

  const signUp = useCallback((details) => authService.register(details).then(applyUser), [applyUser])

  const signOut = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      applyUser(null)
    }
  }, [applyUser])

  const refreshUser = useCallback(() => authService.getCurrentUser().then(applyUser), [applyUser])

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthenticated: status === AUTH_STATUS.AUTHENTICATED,
      isInitializing: status === AUTH_STATUS.LOADING,
      signIn,
      signUp,
      signOut,
      refreshUser,
    }),
    [user, status, signIn, signUp, signOut, refreshUser]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.')
  return context
}
