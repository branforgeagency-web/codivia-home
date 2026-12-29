import { http } from '../httpClient.js'
import { ENDPOINTS } from '../endpoints.js'

// Public checks: no token is sent.
const verify = (endpoint, details) => http.post(endpoint, details, { withAuth: false })

export const certificateService = {
  verifyByNumber: ({ certificateNo }) => verify(ENDPOINTS.CERTIFICATES.VERIFY_NUMBER, { certificateNo }),
  verifyByStudent: ({ studentId, name }) => verify(ENDPOINTS.CERTIFICATES.VERIFY_STUDENT, { studentId, name }),
}
