import { http } from '../httpClient.js'
import { ENDPOINTS } from '../endpoints.js'

export const paymentService = {
  getConfig: () => http.get(ENDPOINTS.PAYMENT.CONFIG, { withAuth: false }).then(({ enabled, appUrl }) => ({ enabled: Boolean(enabled), appUrl: appUrl || null })),

  // { name, chartCount, accessDays, price, discount, amount, couponCode, currency }
  getQuote: (packageId, couponCode) =>
    http.post(ENDPOINTS.PAYMENT.QUOTE, { packageId, couponCode: couponCode || undefined }).then(({ quote }) => quote),

  // Only the package id and coupon are sent: the server prices the order from its own database.
  createOrder: (packageId, couponCode) =>
    http
      .post(ENDPOINTS.PAYMENT.CREATE_ORDER, { packageId, couponCode: couponCode || undefined })
      .then(({ checkout, payment }) => ({ checkout, payment })),

  verify: ({ orderId, paymentId, signature }) =>
    http.post(ENDPOINTS.PAYMENT.VERIFY, { orderId, paymentId, signature }).then(({ payment }) => payment),

  getOrderStatus: (orderId, options) =>
    http.get(ENDPOINTS.PAYMENT.ORDER_STATUS(orderId), options).then(({ payment }) => payment),

  recordAttempt: (orderId, { outcome, code, reason }) =>
    http.post(ENDPOINTS.PAYMENT.RECORD_ATTEMPT(orderId), { outcome, code, reason }).then(({ payment }) => payment),


  listPurchases: () => http.get(ENDPOINTS.PAYMENT.PURCHASES).then(({ purchases }) => purchases || []),
}
