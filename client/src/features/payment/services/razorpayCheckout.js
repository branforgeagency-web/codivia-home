export const CHECKOUT_RESULT = Object.freeze({
  SUCCESS: 'success',
  DISMISSED: 'dismissed',
})

const toFailure = (error = {}) => ({
  code: error.code || null,
  reason: error.description || error.reason || null,
})

/**
 * Opens Razorpay Checkout for an order created by our server and settles exactly once:
 *   { type: SUCCESS, response }            – Razorpay reports a successful payment (still verified server-side)
 *   { type: DISMISSED, lastFailure }       – the window was closed, timed out, or every attempt failed
 * A failed attempt does not settle: Razorpay keeps the window open so the user can retry.
 */
export function openRazorpayCheckout(Razorpay, checkout, { onAttemptFailed } = {}) {
  return new Promise((resolve, reject) => {
    let settled = false
    let lastFailure = null

    const settle = (result) => {
      if (settled) return
      settled = true
      resolve(result)
    }

    const options = {
      key: checkout.key,
      order_id: checkout.orderId,
      amount: checkout.amount,
      currency: checkout.currency,
      name: checkout.name,
      description: checkout.description,
      ...(checkout.image ? { image: checkout.image } : {}),
      prefill: checkout.prefill,
      theme: { color: checkout.themeColor },
      timeout: checkout.timeoutSeconds,
      retry: { enabled: true },
      modal: {
        confirm_close: true,
        escape: false,
        backdropclose: false,
        ondismiss: () => settle({ type: CHECKOUT_RESULT.DISMISSED, lastFailure }),
      },
      handler: (response) => settle({ type: CHECKOUT_RESULT.SUCCESS, response }),
    }

    try {
      const instance = new Razorpay(options)
      instance.on('payment.failed', ({ error } = {}) => {
        lastFailure = toFailure(error)
        onAttemptFailed?.(lastFailure)
      })
      instance.open()
    } catch (error) {
      reject(error)
    }
  })
}
