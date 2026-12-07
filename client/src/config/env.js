const trimTrailingSlash = (value) => value.replace(/\/+$/, '')

export const API_BASE_URL = trimTrailingSlash(import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1')

// The Razorpay key id is never configured on the client: the server returns it with each order.
export const RAZORPAY_CHECKOUT_SCRIPT_URL =
  import.meta.env.VITE_RAZORPAY_CHECKOUT_SCRIPT_URL || 'https://checkout.razorpay.com/v1/checkout.js'

export const REQUEST_TIMEOUT_MS = 20000
