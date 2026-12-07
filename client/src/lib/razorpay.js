import { paymentService } from '../api/services/paymentService.js'
import { RAZORPAY_KEY_ID } from '../config/env.js'

const RAZORPAY_CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'

let scriptPromise = null

const loadRazorpayScript = () => {
  if (window.Razorpay) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = RAZORPAY_CHECKOUT_SRC
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        reject(new Error('Failed to load the payment gateway. Please try again.'))
      }
      document.body.appendChild(script)
    })
  }
  return scriptPromise
}

export const PAYMENT_OUTCOME = Object.freeze({
  SUCCESS: 'success',
  DISMISSED: 'dismissed',
})

export async function startEnrolmentPayment({ user }) {
  if (!user) throw new Error('Please sign in before starting payment.')

  await loadRazorpayScript()
  const order = await paymentService.createOrder()

  return new Promise((resolve, reject) => {
    let settled = false
    const settle = (fn, value) => {
      if (settled) return
      settled = true
      fn(value)
    }

    const checkout = new window.Razorpay({
      key: order.keyId || RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency || 'INR',
      name: 'CODIVIA',
      description: 'Full clinical coding enrolment — all 22 hospital departments',
      order_id: order.orderId,
      prefill: {
        name: user.name || '',
        email: user.email || '',
      },
      theme: { color: '#F26722' },
      handler: async (response) => {
        try {
          const result = await paymentService.verifySignature({
            orderId: response.razorpay_order_id,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          })
          settle(resolve, { outcome: PAYMENT_OUTCOME.SUCCESS, result })
        } catch (error) {
          settle(reject, error)
        }
      },
      modal: {
        ondismiss: () => settle(resolve, { outcome: PAYMENT_OUTCOME.DISMISSED }),
      },
    })

    checkout.open()
  })
}
