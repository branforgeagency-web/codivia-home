const Razorpay = require('razorpay');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');
const { hmacSha256Hex, timingSafeEqualStrings } = require('../utils/cryptoUtils');

const KEY_ID_PATTERN = /^rzp_(test|live)_[A-Za-z0-9]+$/;

let client = null;

const isConfigured = () => Boolean(env.razorpay.keyId && env.razorpay.keySecret);
const isWebhookConfigured = () => Boolean(env.razorpay.webhookSecret);
const isLiveMode = () => env.razorpay.keyId.startsWith('rzp_live_');

const assertConfigured = () => {
  if (!isConfigured()) {
    throw ApiError.serviceUnavailable(
      'Online payments are not available right now. Please try again later.',
      ERROR_CODES.PAYMENT_NOT_CONFIGURED
    );
  }
};

const getClient = () => {
  assertConfigured();
  if (!client) {
    client = new Razorpay({ key_id: env.razorpay.keyId, key_secret: env.razorpay.keySecret });
    // The SDK's axios instance has no timeout by default; a hung gateway call must not hang our request.
    if (client.api?.rq?.defaults) client.api.rq.defaults.timeout = env.razorpay.requestTimeoutMs;
  }
  return client;
};

const describeGatewayError = (error) =>
  error?.error?.description || error?.error?.reason || error?.message || 'Unknown gateway error';

// Network failures, timeouts and 5xx responses are transient: the outcome is unknown and must be reconciled later.
const isTransientGatewayError = (error) => {
  const status = Number(error?.statusCode);
  return !Number.isFinite(status) || status >= 500 || status === 429;
};

const toApiError = (error, operation) => {
  if (error instanceof ApiError) return error;
  console.error(`[Razorpay] ${operation} failed:`, error?.statusCode || '', describeGatewayError(error));
  if (Number(error?.statusCode) === 401) {
    console.error(
      '[Razorpay] Authentication failed: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env are not a valid pair ' +
        '(wrong/truncated secret, or a secret from a different key or mode). Regenerate them in the Dashboard and restart.'
    );
  }
  if (isTransientGatewayError(error)) {
    const wrapped = ApiError.serviceUnavailable(
      'The payment service is temporarily unreachable. Please try again in a moment.',
      ERROR_CODES.PAYMENT_GATEWAY_UNAVAILABLE
    );
    wrapped.isTransient = true;
    return wrapped;
  }
  return ApiError.badGateway('The payment service rejected the request. Please try again.');
};

const withTimeout = (promise, operation) => {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${operation} timed out`)), env.razorpay.requestTimeoutMs + 1000);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

const call = async (operation, fn) => {
  try {
    return await withTimeout(Promise.resolve().then(() => fn(getClient())), operation);
  } catch (error) {
    throw toApiError(error, operation);
  }
};

const createOrder = ({ amount, currency, receipt, notes }) =>
  call('orders.create', (rzp) => rzp.orders.create({ amount, currency, receipt, notes }));

const fetchPayment = (paymentId) => call('payments.fetch', (rzp) => rzp.payments.fetch(paymentId));

const fetchOrderPayments = async (orderId) => {
  const result = await call('orders.fetchPayments', (rzp) => rzp.orders.fetchPayments(orderId));
  return Array.isArray(result?.items) ? result.items : [];
};

const capturePayment = ({ paymentId, amount, currency }) =>
  call('payments.capture', (rzp) => rzp.payments.capture(paymentId, amount, currency));

const isValidCheckoutSignature = ({ orderId, paymentId, signature }) => {
  if (!isConfigured()) return false;
  const expected = hmacSha256Hex(env.razorpay.keySecret, `${orderId}|${paymentId}`);
  return timingSafeEqualStrings(expected, signature);
};

const isValidWebhookSignature = (rawBody, signature) => {
  if (!isWebhookConfigured() || !Buffer.isBuffer(rawBody) || typeof signature !== 'string') return false;
  const expected = hmacSha256Hex(env.razorpay.webhookSecret, rawBody);
  return timingSafeEqualStrings(expected, signature);
};

const checkConfiguration = () => {
  if (!isConfigured()) {
    console.warn('[Payments] Razorpay keys are not set: payment endpoints will answer 503 until they are configured.');
    return;
  }
  if (!KEY_ID_PATTERN.test(env.razorpay.keyId)) {
    console.warn('[Payments] RAZORPAY_KEY_ID does not look like a Razorpay key (expected rzp_test_... or rzp_live_...).');
  }
  if (isLiveMode() && !env.isProduction) {
    console.warn('[Payments] LIVE Razorpay keys are configured outside production. Real money will be charged.');
  }
  if (!isLiveMode() && env.isProduction) {
    console.warn('[Payments] TEST Razorpay keys are configured in production. No real payments will be collected.');
  }
  if (!isWebhookConfigured()) {
    console.warn('[Payments] RAZORPAY_WEBHOOK_SECRET is not set: webhooks are rejected and recovery relies on reconciliation only.');
  }
};

module.exports = {
  isConfigured,
  isWebhookConfigured,
  assertConfigured,
  checkConfiguration,
  createOrder,
  fetchPayment,
  fetchOrderPayments,
  capturePayment,
  isValidCheckoutSignature,
  isValidWebhookSignature,
};
