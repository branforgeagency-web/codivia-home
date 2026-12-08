import { createAsyncThunk } from '@reduxjs/toolkit'
import { paymentService } from '../../api/services/paymentService.js'
import { NETWORK_ERROR_CODE, TIMEOUT_ERROR_CODE } from '../../api/ApiError.js'
import { backoffDelay, retryWithBackoff, wait } from '../../utils/retry.js'
import {
  ATTEMPT_OUTCOME,
  CHECKOUT_STATUS,
  ORDER_STATUS,
  PAYMENT_ERROR_CODE,
  PAYMENT_TIMING,
} from './paymentConstants.js'
import {
  checkoutAlreadyOwned,
  checkoutCancelled,
  checkoutConfirming,
  checkoutFailed,
  checkoutOrderReady,
  checkoutPreparing,
  checkoutSucceeded,
  checkoutVerifying,
  paymentConfigLoaded,
  purchasesFailed,
  purchasesLoaded,
  purchasesLoading,
  selectCheckout,
  selectIsCheckoutBusy,
} from './paymentSlice.js'
import { loadRazorpay } from './services/razorpayLoader.js'
import { CHECKOUT_RESULT, openRazorpayCheckout } from './services/razorpayCheckout.js'
import { pendingCheckoutStorage } from './services/pendingCheckoutStorage.js'

const MESSAGES = Object.freeze({
  OFFLINE: 'You appear to be offline. Reconnect to the internet and try again.',
  GENERIC: 'We could not start the payment. Please try again.',
  CANCELLED: 'Payment cancelled. You have not been charged.',
  REFUNDED: 'This payment was refunded to your original payment method.',
  EXPIRED: 'This checkout session expired. Please start again.',
  VERIFY_FAILED:
    'We could not confirm this payment. If money was debited, it will be confirmed automatically or refunded within 5–7 working days.',
  CONFIRMATION_DELAYED:
    'Your bank is taking longer than usual. You can close this window: we will keep checking and unlock your package as soon as it is confirmed.',
})

const TRANSIENT_CODES = new Set([NETWORK_ERROR_CODE, TIMEOUT_ERROR_CODE, PAYMENT_ERROR_CODE.PAYMENT_GATEWAY_UNAVAILABLE])

// Outcome unknown (connection dropped, server restarted, gateway slow): safe to retry idempotent calls.
const isTransientError = (error) => TRANSIENT_CODES.has(error?.code) || Number(error?.status) >= 500

const isAbortError = (error) => error?.name === 'AbortError'

const toErrorPayload = (error, fallback = MESSAGES.GENERIC) => ({
  message: error?.message || fallback,
  code: error?.code || null,
})

const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false

const waitUntilOnline = (signal) =>
  new Promise((resolve, reject) => {
    if (!isOffline()) {
      resolve()
      return
    }
    const onOnline = () => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }
    const onAbort = () => {
      window.removeEventListener('online', onOnline)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    window.addEventListener('online', onOnline, { once: true })
    signal?.addEventListener('abort', onAbort, { once: true })
  })

/* -------------------------------------------------------------- purchases */

export const fetchPurchases = () => async (dispatch) => {
  dispatch(purchasesLoading())
  try {
    dispatch(purchasesLoaded(await paymentService.listPurchases()))
  } catch (error) {
    dispatch(purchasesFailed(toErrorPayload(error)))
  }
}

export const fetchPaymentConfig = () => async (dispatch) => {
  try {
    dispatch(paymentConfigLoaded(await paymentService.getConfig()))
  } catch {
    // Unknown availability: leave buttons enabled and let the server answer at checkout time.
  }
}

/* ------------------------------------------------------- order settlement */

const settleOrder = (dispatch, payment, { onUnpaid } = {}) => {
  switch (payment?.status) {
    case ORDER_STATUS.PAID:
      pendingCheckoutStorage.clear(payment.orderId)
      dispatch(checkoutSucceeded({ payment }))
      dispatch(fetchPurchases())
      return true
    case ORDER_STATUS.REFUNDED:
      pendingCheckoutStorage.clear(payment.orderId)
      dispatch(checkoutFailed({ message: MESSAGES.REFUNDED }))
      return true
    case ORDER_STATUS.PROCESSING:
      return false
    default:
      onUnpaid?.(payment)
      return true
  }
}

/* ----------------------------------------------------- confirmation polling */

let pollController = null

export const stopConfirmationPolling = () => {
  pollController?.abort()
  pollController = null
}

export const isConfirmationPolling = () => Boolean(pollController)

// Keeps asking the server (which reconciles with Razorpay) until the order settles, pausing while offline.
export const pollOrderConfirmation =
  ({ orderId }) =>
  async (dispatch, getState) => {
    stopConfirmationPolling()
    const controller = new AbortController()
    pollController = controller
    const startedAt = Date.now()
    let attempt = 0

    const stillTracking = () => selectCheckout(getState()).orderId === orderId && !controller.signal.aborted

    try {
      while (stillTracking()) {
        if (Date.now() - startedAt > PAYMENT_TIMING.POLL_MAX_DURATION_MS) {
          dispatch(checkoutConfirming({ orderId, notice: MESSAGES.CONFIRMATION_DELAYED }))
          return
        }

        await wait(
          backoffDelay(attempt, { baseDelayMs: PAYMENT_TIMING.POLL_BASE_DELAY_MS, maxDelayMs: PAYMENT_TIMING.POLL_MAX_DELAY_MS }),
          controller.signal
        )
        attempt += 1
        await waitUntilOnline(controller.signal)

        let payment
        try {
          payment = await paymentService.getOrderStatus(orderId, { signal: controller.signal })
        } catch (error) {
          if (isAbortError(error)) throw error
          if (isTransientError(error) || error.code === PAYMENT_ERROR_CODE.RATE_LIMITED) continue
          pendingCheckoutStorage.clear(orderId)
          dispatch(checkoutFailed(toErrorPayload(error, MESSAGES.VERIFY_FAILED)))
          return
        }

        if (!stillTracking()) return

        const settled = settleOrder(dispatch, payment, {
          onUnpaid: (latest) => {
            if (latest.status === ORDER_STATUS.CREATED) return
            pendingCheckoutStorage.clear(orderId)
            dispatch(checkoutCancelled({ message: latest.status === ORDER_STATUS.EXPIRED ? MESSAGES.EXPIRED : MESSAGES.CANCELLED }))
          },
        })
        // CREATED while confirming means Razorpay has not reported a successful payment yet: keep waiting.
        if (settled && payment.status !== ORDER_STATUS.CREATED) return
      }
    } catch (error) {
      if (!isAbortError(error)) throw error
    } finally {
      if (pollController === controller) pollController = null
    }
  }

/* ------------------------------------------------------------ checkout flow */

const reportAttempt = (orderId, outcome, failure) =>
  paymentService.recordAttempt(orderId, { outcome, code: failure?.code, reason: failure?.reason })

const verifyAndSettle = async (dispatch, { orderId, response }) => {
  dispatch(checkoutVerifying())
  try {
    // Verification is idempotent on the server, so retrying through a flaky connection is safe.
    const payment = await retryWithBackoff(
      () =>
        paymentService.verify({
          orderId: response.razorpay_order_id,
          paymentId: response.razorpay_payment_id,
          signature: response.razorpay_signature,
        }),
      {
        retries: PAYMENT_TIMING.VERIFY_RETRIES,
        baseDelayMs: PAYMENT_TIMING.VERIFY_BASE_DELAY_MS,
        maxDelayMs: PAYMENT_TIMING.VERIFY_MAX_DELAY_MS,
        shouldRetry: (error) => isTransientError(error) && !isOffline(),
      }
    )
    const keepConfirming = () => {
      dispatch(checkoutConfirming({ orderId, payment }))
      dispatch(pollOrderConfirmation({ orderId }))
    }
    const settled = settleOrder(dispatch, payment, {
      onUnpaid: (latest) => {
        if (latest?.status === ORDER_STATUS.CREATED) {
          keepConfirming()
          return
        }
        pendingCheckoutStorage.clear(orderId)
        dispatch(checkoutFailed({ message: MESSAGES.VERIFY_FAILED }))
      },
    })
    if (!settled) keepConfirming()
  } catch (error) {
    if (isTransientError(error)) {
      // The payment may well have succeeded: keep the recovery record and confirm via polling.
      dispatch(checkoutConfirming({ orderId }))
      dispatch(pollOrderConfirmation({ orderId }))
      return
    }
    pendingCheckoutStorage.clear(orderId)
    dispatch(checkoutFailed(toErrorPayload(error, MESSAGES.VERIFY_FAILED)))
  }
}

const handleDismissed = async (dispatch, { orderId, lastFailure }) => {
  let latest = null
  try {
    // The server re-checks with Razorpay: a UPI payment can complete after the window was closed.
    latest = await reportAttempt(orderId, ATTEMPT_OUTCOME.DISMISSED, lastFailure)
  } catch {
    // Unknown outcome: keep the recovery record so the next visit or reconnect reconciles it.
    dispatch(checkoutCancelled({ message: lastFailure?.reason || MESSAGES.CANCELLED }))
    return
  }

  const settled = settleOrder(dispatch, latest, {
    onUnpaid: () => {
      pendingCheckoutStorage.clear(orderId)
      if (lastFailure) {
        dispatch(checkoutFailed({ message: lastFailure.reason || MESSAGES.GENERIC, code: lastFailure.code }))
      } else {
        dispatch(checkoutCancelled({ message: MESSAGES.CANCELLED }))
      }
    },
  })
  if (!settled) {
    dispatch(checkoutConfirming({ orderId, payment: latest }))
    dispatch(pollOrderConfirmation({ orderId }))
  }
}

const handleStartError = async (dispatch, error) => {
  if (error?.code === PAYMENT_ERROR_CODE.ALREADY_PURCHASED) {
    dispatch(checkoutAlreadyOwned({ message: error.message }))
    dispatch(fetchPurchases())
    return
  }
  // Keys not configured on the server: disable buy buttons app-wide so nobody else hits this.
  if (error?.code === PAYMENT_ERROR_CODE.PAYMENT_NOT_CONFIGURED) {
    dispatch(paymentConfigLoaded({ enabled: false }))
  }
  dispatch(checkoutFailed(toErrorPayload(error)))
}

export const startCheckout = createAsyncThunk(
  'payment/startCheckout',
  async ({ pkg, chartStart, userId }, { dispatch }) => {
    dispatch(checkoutPreparing({ packageId: pkg.id, packageName: pkg.name }))

    if (isOffline()) {
      dispatch(checkoutFailed({ message: MESSAGES.OFFLINE, code: PAYMENT_ERROR_CODE.OFFLINE }))
      return
    }

    let Razorpay
    let order
    try {
      ;[Razorpay, order] = await Promise.all([loadRazorpay(), paymentService.createOrder(pkg.id, chartStart)])
    } catch (error) {
      await handleStartError(dispatch, error)
      return
    }

    const { checkout, payment } = order
    pendingCheckoutStorage.save({ userId, orderId: checkout.orderId, packageId: pkg.id, packageName: pkg.name })
    dispatch(checkoutOrderReady({ orderId: checkout.orderId, payment }))

    let result
    try {
      result = await openRazorpayCheckout(Razorpay, checkout, {
        onAttemptFailed: (failure) => reportAttempt(checkout.orderId, ATTEMPT_OUTCOME.FAILED, failure).catch(() => {}),
      })
    } catch (error) {
      pendingCheckoutStorage.clear(checkout.orderId)
      dispatch(checkoutFailed(toErrorPayload(error)))
      return
    }

    if (result.type === CHECKOUT_RESULT.DISMISSED) {
      await handleDismissed(dispatch, { orderId: checkout.orderId, lastFailure: result.lastFailure })
      return
    }
    await verifyAndSettle(dispatch, { orderId: checkout.orderId, response: result.response })
  },
  {
    // Synchronous guard: a second click while a checkout is active is dropped before any request is made.
    condition: (_, { getState }) => !selectIsCheckoutBusy(getState()),
  }
)

/* ---------------------------------------------------------------- recovery */

// Picks up a checkout interrupted by a refresh, closed tab, crash or lost connection.
export const resumePendingCheckout =
  ({ userId }) =>
  async (dispatch, getState) => {
    if (!userId || selectIsCheckoutBusy(getState())) return
    const record = pendingCheckoutStorage.loadFor(userId)
    if (!record) return

    let payment
    try {
      payment = await paymentService.getOrderStatus(record.orderId)
    } catch (error) {
      if (error?.status === 404) pendingCheckoutStorage.clear(record.orderId)
      return
    }

    if (selectIsCheckoutBusy(getState())) return
    const context = { orderId: record.orderId, packageId: record.packageId, packageName: record.packageName, payment }

    if (payment.status === ORDER_STATUS.PROCESSING) {
      dispatch(checkoutConfirming(context))
      dispatch(pollOrderConfirmation({ orderId: record.orderId }))
      return
    }
    if (payment.status === ORDER_STATUS.PAID) {
      dispatch(checkoutConfirming(context))
    }
    // Unpaid leftovers (closed before paying, expired) are cleared silently.
    settleOrder(dispatch, payment, { onUnpaid: () => pendingCheckoutStorage.clear(record.orderId) })
  }

export const resumeConfirmationIfNeeded = () => (dispatch, getState) => {
  const checkout = selectCheckout(getState())
  if (checkout.status === CHECKOUT_STATUS.CONFIRMING && checkout.orderId && !isConfirmationPolling()) {
    dispatch(pollOrderConfirmation({ orderId: checkout.orderId }))
  }
}
