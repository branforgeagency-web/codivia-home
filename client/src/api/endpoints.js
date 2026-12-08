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
  DEPARTMENTS: Object.freeze({
    PUBLIC: '/departments/public',
  }),
  PAYMENT: Object.freeze({
    CONFIG: '/payment/config',
    CREATE_ORDER: '/payment/orders',
    ORDER_STATUS: (orderId) => `/payment/orders/${encodeURIComponent(orderId)}`,
    RECORD_ATTEMPT: (orderId) => `/payment/orders/${encodeURIComponent(orderId)}/attempts`,
    VERIFY: '/payment/verify',
    PURCHASES: '/payment/purchases',
    PACKAGE_BLOCKS: (packageId) => `/payment/packages/${encodeURIComponent(packageId)}/blocks`,
  }),
})

export const PUBLIC_AUTH_ENDPOINTS = new Set([
  ENDPOINTS.AUTH.REGISTER,
  ENDPOINTS.AUTH.LOGIN,
  ENDPOINTS.AUTH.REFRESH,
  ENDPOINTS.AUTH.LOGOUT,
])
