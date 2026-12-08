import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useAuth } from '../../../context/AuthContext.jsx'
import { startCheckout } from '../paymentThunks.js'
import {
  blockPickerClosed,
  blockPickerOpened,
  selectActiveCheckoutPackageId,
  selectIsCheckoutBusy,
  selectOwnedPackageIds,
  selectPaymentsEnabled,
} from '../paymentSlice.js'

/**
 * Single entry point for buying a package from any screen.
 * `buy` opens the chart range picker; `buyBlock` starts payment for the chosen range.
 * `onRequireAuth` is called instead when nobody is signed in.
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
      dispatch(blockPickerOpened({ id: pkg.id, name: pkg.name }))
    },
    [dispatch, isAuthenticated, user, onRequireAuth]
  )

  const buyBlock = useCallback(
    (pkg, chartStart) => {
      if (!pkg?.id || !user) return
      dispatch(blockPickerClosed())
      dispatch(startCheckout({ pkg: { id: pkg.id, name: pkg.name }, chartStart, userId: user.id }))
    },
    [dispatch, user]
  )

  return {
    buy,
    buyBlock,
    isBusy,
    activePackageId,
    paymentsEnabled,
    isOwned: useCallback((packageId) => ownedPackageIds.has(packageId), [ownedPackageIds]),
  }
}
