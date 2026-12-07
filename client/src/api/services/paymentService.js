import { http } from '../httpClient.js'
import { ENDPOINTS } from '../endpoints.js'

export const paymentService = {
  getConfig: () => http.get(ENDPOINTS.PAYMENT.CONFIG, { withAuth: false }).then(({ enabled }) => ({ enabled: Boolean(enabled) })),

  // Only the package id is sent: the server prices the order from its own database.
  createOrder: (packageId) =>
    http.post(ENDPOINTS.PAYMENT.CREATE_ORDER, { packageId }).then(({ checkout, payment }) => ({ checkout, payment })),

  verify: ({ orderId, paymentId, signature }) =>
    http.post(ENDPOINTS.PAYMENT.VERIFY, { orderId, paymentId, signature }).then(({ payment }) => payment),

  getOrderStatus: (orderId, options) =>
    http.get(ENDPOINTS.PAYMENT.ORDER_STATUS(orderId), options).then(({ payment }) => payment),

  recordAttempt: (orderId, { outcome, code, reason }) =>
    http.post(ENDPOINTS.PAYMENT.RECORD_ATTEMPT(orderId), { outcome, code, reason }).then(({ payment }) => payment),

  listPurchases: () => http.get(ENDPOINTS.PAYMENT.PURCHASES).then(({ purchases }) => purchases || []),
}
