const PAYMENT_STATUS = Object.freeze({
  CREATED: 'created',
  PROCESSING: 'processing',
  PAID: 'captured',
  FAILED: 'failed',
  EXPIRED: 'expired',
  REFUNDED: 'refunded',
});

const OPEN_PAYMENT_STATUSES = Object.freeze([PAYMENT_STATUS.CREATED, PAYMENT_STATUS.PROCESSING]);
const SETTLED_PAYMENT_STATUSES = Object.freeze([PAYMENT_STATUS.PAID, PAYMENT_STATUS.REFUNDED]);

const PAYMENT_PURPOSE = Object.freeze({
  PACKAGE_PURCHASE: 'package_purchase',
});

const VERIFIED_VIA = Object.freeze({
  CHECKOUT: 'checkout',
  WEBHOOK: 'webhook',
  RECONCILE: 'reconcile',
});

const ATTEMPT_OUTCOME = Object.freeze({
  DISMISSED: 'dismissed',
  FAILED: 'failed',
  INVALID_SIGNATURE: 'invalid_signature',
});

const GATEWAY_PAYMENT_STATUS = Object.freeze({
  CREATED: 'created',
  AUTHORIZED: 'authorized',
  CAPTURED: 'captured',
  FAILED: 'failed',
  REFUNDED: 'refunded',
});

const WEBHOOK_EVENTS = Object.freeze({
  PAYMENT_AUTHORIZED: 'payment.authorized',
  PAYMENT_CAPTURED: 'payment.captured',
  PAYMENT_FAILED: 'payment.failed',
  ORDER_PAID: 'order.paid',
  REFUND_PROCESSED: 'refund.processed',
});

const GATEWAY_LIMITS = Object.freeze({
  MIN_AMOUNT_SUBUNITS: 100,
  CURRENCY_SUBUNIT_FACTOR: 100,
  RECEIPT_MAX_LENGTH: 40,
  CLIENT_TEXT_MAX_LENGTH: 200,
});

const GATEWAY_ID_PATTERNS = Object.freeze({
  ORDER: /^order_[A-Za-z0-9]{6,32}$/,
  PAYMENT: /^pay_[A-Za-z0-9]{6,32}$/,
  SIGNATURE: /^[a-f0-9]{64}$/,
});

const PAYMENT_ROUTE_PATHS = Object.freeze({
  BASE: '/payment',
  WEBHOOK: '/webhook',
  INTEGRATION: '/integration', // server-to-server: the Codivia tool's checkout
});

// The stored value for a paid order stays 'captured' for compatibility with existing records.
const PUBLIC_STATUS_OVERRIDES = Object.freeze({ [PAYMENT_STATUS.PAID]: 'paid' });
const toPublicStatus = (status) => PUBLIC_STATUS_OVERRIDES[status] || status;

module.exports = {
  toPublicStatus,
  PAYMENT_ROUTE_PATHS,
  PAYMENT_STATUS,
  OPEN_PAYMENT_STATUSES,
  SETTLED_PAYMENT_STATUSES,
  PAYMENT_PURPOSE,
  VERIFIED_VIA,
  ATTEMPT_OUTCOME,
  GATEWAY_PAYMENT_STATUS,
  WEBHOOK_EVENTS,
  GATEWAY_LIMITS,
  GATEWAY_ID_PATTERNS,
};
