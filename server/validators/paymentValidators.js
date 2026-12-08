const { required, objectId, pattern, oneOf, maxLength } = require('./rules');
const { GATEWAY_ID_PATTERNS, ATTEMPT_OUTCOME, GATEWAY_LIMITS } = require('../constants/paymentConstants');

const trim = (value) => String(value).trim();
const positiveInteger = (label) => (value) =>
  Number.isInteger(Number(value)) && Number(value) >= 1 ? null : `${label} is invalid.`;
const optionalText = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);

const orderIdField = {
  rules: [required('Order id'), pattern('Order id', GATEWAY_ID_PATTERNS.ORDER)],
  sanitize: trim,
};

const createOrderSchema = {
  packageId: {
    rules: [required('Package'), objectId('Package')],
    sanitize: trim,
  },
  chartStart: {
    rules: [required('Chart range'), positiveInteger('Chart range')],
    sanitize: Number,
  },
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

const packageParamsSchema = {
  packageId: {
    rules: [required('Package'), objectId('Package')],
    sanitize: trim,
  },
};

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

module.exports = { createOrderSchema, verifyPaymentSchema, orderParamsSchema, packageParamsSchema, recordAttemptSchema };
