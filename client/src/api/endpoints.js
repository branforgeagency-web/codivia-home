export const ENDPOINTS = Object.freeze({
  AUTH: Object.freeze({
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    LOGOUT_ALL: '/auth/logout-all',
    ME: '/auth/me',
  }),
  PACKAGES: Object.freeze({
    LIST: '/packages',

  }),
  DEPARTMENTS: Object.freeze({
    PUBLIC: '/departments/public',
  }),
  CERTIFICATES: Object.freeze({
    VERIFY_NUMBER: '/certificates/verify/number',
    VERIFY_STUDENT: '/certificates/verify/student',
  }),
  PAYMENT: Object.freeze({
    CONFIG: '/payment/config',
    QUOTE: '/payment/quote',
    CREATE_ORDER: '/payment/orders',
    ORDER_STATUS: (orderId) => `/payment/orders/${encodeURIComponent(orderId)}`,
    RECORD_ATTEMPT: (orderId) => `/payment/orders/${encodeURIComponent(orderId)}/attempts`,
    VERIFY: '/payment/verify',
    PURCHASES: '/payment/purchases',

  }),
})

export const PUBLIC_AUTH_ENDPOINTS = new Set([
  ENDPOINTS.AUTH.REGISTER,
  ENDPOINTS.AUTH.LOGIN,
  ENDPOINTS.AUTH.REFRESH,
  ENDPOINTS.AUTH.LOGOUT,
])
