import { useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useAuth } from '../../../context/AuthContext.jsx'
import { CHECKOUT_STATUS, UNLOAD_GUARDED_STATUSES } from '../paymentConstants.js'
import { paymentReset, selectCheckout } from '../paymentSlice.js'
import {
  fetchPaymentConfig,
  fetchPurchases,
  resumeConfirmationIfNeeded,
  resumePendingCheckout,
  stopConfirmationPolling,
} from '../paymentThunks.js'

// App-wide payment housekeeping: session changes, interrupted-checkout recovery,
// reconnect handling and protection against closing the tab mid-verification.
export function usePaymentLifecycle() {
  const dispatch = useDispatch()
  const { user, refreshUser } = useAuth()
  const checkout = useSelector(selectCheckout)
  const userId = user?.id || null
  const refreshedOrderRef = useRef(null)

  useEffect(() => {
    dispatch(fetchPaymentConfig())
  }, [dispatch])

  useEffect(() => {
    if (!userId) {
      stopConfirmationPolling()
      dispatch(paymentReset())
      return
    }
    dispatch(fetchPurchases())
    dispatch(resumePendingCheckout({ userId }))
  }, [dispatch, userId])

  useEffect(() => {
    if (!userId) return undefined
    const handleOnline = () => {
      dispatch(resumeConfirmationIfNeeded())
      dispatch(resumePendingCheckout({ userId }))
    }
    window.addEventListener('online', handleOnline)
    return () => window.removeEventListener('online', handleOnline)
  }, [dispatch, userId])

  useEffect(() => {
    if (!UNLOAD_GUARDED_STATUSES.includes(checkout.status)) return undefined
    const warnBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [checkout.status])

  useEffect(() => {
    if (checkout.status !== CHECKOUT_STATUS.SUCCEEDED || !checkout.orderId) return
    if (refreshedOrderRef.current === checkout.orderId) return
    refreshedOrderRef.current = checkout.orderId
    refreshUser().catch(() => {})
  }, [checkout.status, checkout.orderId, refreshUser])

  useEffect(() => () => stopConfirmationPolling(), [])
}
