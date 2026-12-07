import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useAuth } from '../../../context/AuthContext.jsx'
import { startCheckout } from '../paymentThunks.js'
import {
  selectActiveCheckoutPackageId,
  selectIsCheckoutBusy,
  selectOwnedPackageIds,
  selectPaymentsEnabled,
} from '../paymentSlice.js'

/**
 * Single entry point for buying a package from any screen.
 * `onRequireAuth` is called instead of starting checkout when nobody is signed in.
 */
export function useCheckout({ onRequireAuth } = {}) {
  const dispatch = useDispatch()
  const { user, isAuthenticated } = useAuth()
  const isBusy = useSelector(selectIsCheckoutBusy)
  const activePackageId = useSelector(selectActiveCheckoutPackageId)
  const ownedPackageIds = useSelector(selectOwnedPackageIds)
  const paymentsEnabled = useSelector(selectPaymentsEnabled)

  const buy = useCallback(
    (pkg) => {
      if (!pkg?.id) return
      if (!isAuthenticated || !user) {
        onRequireAuth?.(pkg)
        return
      }
      dispatch(startCheckout({ pkg: { id: pkg.id, name: pkg.name }, userId: user.id }))
    },
    [dispatch, isAuthenticated, user, onRequireAuth]
  )

  return {
    buy,
    isBusy,
    activePackageId,
    paymentsEnabled,
    isOwned: useCallback((packageId) => ownedPackageIds.has(packageId), [ownedPackageIds]),
  }
}
