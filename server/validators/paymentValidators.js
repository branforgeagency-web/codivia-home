const { required, objectId, pattern, oneOf, maxLength } = require('./rules');
const { GATEWAY_ID_PATTERNS, ATTEMPT_OUTCOME, GATEWAY_LIMITS } = require('../constants/paymentConstants');
const { COUPON_CODE_PATTERN } = require('../constants/couponConstants');

const trim = (value) => String(value).trim();
const toCouponCode = (value) => (value ? String(value).trim().toUpperCase() : null);
const optionalText = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);

const orderIdField = {
  rules: [required('Order id'), pattern('Order id', GATEWAY_ID_PATTERNS.ORDER)],
  sanitize: trim,
};

const couponCode = {
  rules: [(value) => (!value || (typeof value === 'string' && COUPON_CODE_PATTERN.test(toCouponCode(value))) ? null : 'This coupon code is not valid.')],
  sanitize: toCouponCode,
};

const createOrderSchema = {
  packageId: {
    rules: [required('Package'), objectId('Package')],
    sanitize: trim,
  },
  couponCode,
};

const verifyPaymentSchema = {
  orderId: orderIdField,
  paymentId: {
    rules: [required('Payment id'), pattern('Payment id', GATEWAY_ID_PATTERNS.PAYMENT)],
    sanitize: trim,
  },
  signature: {
    rules: [required('Signature'), pattern('Signature', GATEWAY_ID_PATTERNS.SIGNATURE)],
    sanitize: trim,
  },
};

const orderParamsSchema = { orderId: orderIdField };


const CLIENT_REPORTABLE_OUTCOMES = [ATTEMPT_OUTCOME.DISMISSED, ATTEMPT_OUTCOME.FAILED];

const recordAttemptSchema = {
  outcome: {
    rules: [required('Outcome'), oneOf('Outcome', CLIENT_REPORTABLE_OUTCOMES)],
  },
  code: {
    rules: [maxLength('Code', GATEWAY_LIMITS.CLIENT_TEXT_MAX_LENGTH)],
    sanitize: optionalText,
  },
  reason: {
    rules: [maxLength('Reason', GATEWAY_LIMITS.CLIENT_TEXT_MAX_LENGTH)],
    sanitize: optionalText,
  },
};

module.exports = { createOrderSchema, verifyPaymentSchema, orderParamsSchema, recordAttemptSchema };
