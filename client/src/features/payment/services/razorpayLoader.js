import { RAZORPAY_CHECKOUT_SCRIPT_URL } from '../../../config/env.js'
import { PAYMENT_ERROR_CODE, PAYMENT_TIMING } from '../paymentConstants.js'
import { retryWithBackoff } from '../../../utils/retry.js'

const SCRIPT_ATTRIBUTE = 'data-razorpay-checkout'

let loadPromise = null

const sdkLoadError = () => {
  const error = new Error('Could not load the secure payment window. Check your connection and try again.')
  error.code = PAYMENT_ERROR_CODE.SDK_LOAD_FAILED
  return error
}

const injectScript = () =>
  new Promise((resolve, reject) => {
    document.querySelectorAll(`script[${SCRIPT_ATTRIBUTE}]`).forEach((node) => node.remove())

    const script = document.createElement('script')
    script.src = RAZORPAY_CHECKOUT_SCRIPT_URL
    script.async = true
    script.setAttribute(SCRIPT_ATTRIBUTE, 'true')

    const timer = setTimeout(() => fail(), PAYMENT_TIMING.SDK_LOAD_TIMEOUT_MS)
    const fail = () => {
      clearTimeout(timer)
      script.remove()
      reject(sdkLoadError())
    }

    script.onload = () => {
      clearTimeout(timer)
      if (typeof window.Razorpay === 'function') resolve(window.Razorpay)
      else fail()
    }
    script.onerror = fail
    document.body.appendChild(script)
  })

export function loadRazorpay() {
  if (typeof window.Razorpay === 'function') return Promise.resolve(window.Razorpay)
  if (!loadPromise) {
    loadPromise = retryWithBackoff(injectScript, {
      retries: PAYMENT_TIMING.SDK_LOAD_RETRIES,
      baseDelayMs: 1000,
      maxDelayMs: 4000,
      shouldRetry: () => navigator.onLine !== false,
    }).catch((error) => {
      loadPromise = null
      throw error
    })
  }
  return loadPromise
}
