import { http } from '../httpClient.js'
import { ENDPOINTS } from '../endpoints.js'

export const paymentService = {
  createOrder: () => http.post(ENDPOINTS.PAYMENT.CREATE_ORDER),

  verifySignature: ({ orderId, paymentId, signature }) =>
    http.post(ENDPOINTS.PAYMENT.VERIFY_SIGNATURE, { orderId, paymentId, signature }),
}
