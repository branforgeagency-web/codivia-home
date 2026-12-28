import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useAuth } from '../../../context/AuthContext.jsx'
import { startCheckout } from '../paymentThunks.js'
import {
  purchaseDialogClosed,
  purchaseDialogOpened,
  selectActiveCheckoutPackageId,
  selectIsCheckoutBusy,
  selectPaymentsEnabled,
} from '../paymentSlice.js'

/**
 * Single entry point for buying a package from any screen.
 * `buy` opens the purchase dialog (price, coupon); `pay` starts the payment.
 * `onRequireAuth` is called instead when nobody is signed in.
 */
export function useCheckout({ onRequireAuth } = {}) {
  const dispatch = useDispatch()
  const { user, isAuthenticated } = useAuth()
  const isBusy = useSelector(selectIsCheckoutBusy)
  const activePackageId = useSelector(selectActiveCheckoutPackageId)

  const paymentsEnabled = useSelector(selectPaymentsEnabled)

  const buy = useCallback(
    (pkg) => {
      if (!pkg?.id) return
      if (!isAuthenticated || !user) {
        onRequireAuth?.(pkg)
        return
      }
      dispatch(purchaseDialogOpened({ id: pkg.id, name: pkg.name }))
    },
    [dispatch, isAuthenticated, user, onRequireAuth]
  )

  const pay = useCallback(
    (pkg, couponCode) => {
      if (!pkg?.id || !user) return
      dispatch(purchaseDialogClosed())
      dispatch(startCheckout({ pkg: { id: pkg.id, name: pkg.name }, couponCode, userId: user.id }))
    },
    [dispatch, user]
  )

  return {
    buy,
    pay,
    isBusy,
    activePackageId,
    paymentsEnabled,
  }
}
