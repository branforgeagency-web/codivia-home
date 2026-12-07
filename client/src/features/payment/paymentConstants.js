export const CHECKOUT_STATUS = Object.freeze({
  IDLE: 'idle',
  PREPARING: 'preparing',
  AWAITING_PAYMENT: 'awaiting_payment',
  VERIFYING: 'verifying',
  CONFIRMING: 'confirming',
  SUCCEEDED: 'succeeded',
  ALREADY_OWNED: 'already_owned',
  CANCELLED: 'cancelled',
  FAILED: 'failed',
})

// A new checkout cannot start while one of these is active (multi-click / double-submit guard).
export const BUSY_CHECKOUT_STATUSES = Object.freeze([
  CHECKOUT_STATUS.PREPARING,
  CHECKOUT_STATUS.AWAITING_PAYMENT,
  CHECKOUT_STATUS.VERIFYING,
  CHECKOUT_STATUS.CONFIRMING,
])

// Leaving the page during these would interrupt a request whose outcome we need.
export const UNLOAD_GUARDED_STATUSES = Object.freeze([CHECKOUT_STATUS.PREPARING, CHECKOUT_STATUS.VERIFYING])

// Mirrors the server's public order statuses.
export const ORDER_STATUS = Object.freeze({
  CREATED: 'created',
  PROCESSING: 'processing',
  PAID: 'paid',
  FAILED: 'failed',
  EXPIRED: 'expired',
  REFUNDED: 'refunded',
})

export const ATTEMPT_OUTCOME = Object.freeze({
  DISMISSED: 'dismissed',
  FAILED: 'failed',
})

export const PAYMENT_ERROR_CODE = Object.freeze({
  OFFLINE: 'OFFLINE',
  SDK_LOAD_FAILED: 'SDK_LOAD_FAILED',
  ALREADY_PURCHASED: 'ALREADY_PURCHASED',
  PAYMENT_IN_PROGRESS: 'PAYMENT_IN_PROGRESS',
  PAYMENT_NOT_CONFIGURED: 'PAYMENT_NOT_CONFIGURED',
  PAYMENT_GATEWAY_UNAVAILABLE: 'PAYMENT_GATEWAY_UNAVAILABLE',
  RATE_LIMITED: 'RATE_LIMITED',
})

export const PAYMENT_TIMING = Object.freeze({
  SDK_LOAD_TIMEOUT_MS: 15000,
  SDK_LOAD_RETRIES: 2,
  VERIFY_RETRIES: 5,
  VERIFY_BASE_DELAY_MS: 1500,
  VERIFY_MAX_DELAY_MS: 10000,
  POLL_BASE_DELAY_MS: 3000,
  POLL_MAX_DELAY_MS: 20000,
  POLL_MAX_DURATION_MS: 5 * 60 * 1000,
  PENDING_RECORD_MAX_AGE_MS: 48 * 60 * 60 * 1000,
})
