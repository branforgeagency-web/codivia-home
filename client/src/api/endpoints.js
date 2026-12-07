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
    DEPARTMENTS: '/packages/departments',
    DEPARTMENT: (deptId) => `/packages/departments/${encodeURIComponent(deptId)}`,
  }),
  PAYMENT: Object.freeze({
    CREATE_ORDER: '/payment/create-order',
    VERIFY_SIGNATURE: '/payment/verify-signature',
  }),
})

export const PUBLIC_AUTH_ENDPOINTS = new Set([
  ENDPOINTS.AUTH.REGISTER,
  ENDPOINTS.AUTH.LOGIN,
  ENDPOINTS.AUTH.REFRESH,
  ENDPOINTS.AUTH.LOGOUT,
])
