const dotenv = require('dotenv');

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

const requireInProduction = (key, fallback) => {
  const value = process.env[key];
  if (value) return value;
  if (isProduction) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return fallback;
};

const readTrimmed = (key) => (process.env[key] || '').trim();

const parseNumber = (value, fallback) => {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

const parseBoolean = (value, fallback) => {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).trim().toLowerCase());
};

const parseList = (value) =>
  (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URL || process.env.MONGODB_URI || 'mongodb://localhost:27017/Codivia',
  apiPrefix: '/api/v1',

  corsOrigins: [
    'http://localhost:5173',
    'http://localhost:3000',
    // Browsers send the origin without a trailing slash, so "https://site.com/" must still match.
    ...parseList(process.env.CLIENT_URL).map((url) => url.replace(/\/+$/, '')),
  ],

  jwt: {
    accessSecret: requireInProduction('JWT_ACCESS_SECRET', 'dev_access_secret_change_me'),
    refreshSecret: requireInProduction('JWT_REFRESH_SECRET', 'dev_refresh_secret_change_me'),
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresInDays: Number(process.env.JWT_REFRESH_EXPIRES_IN_DAYS) || 7,
    issuer: 'codivia-api',
    audience: 'codivia-client',
  },

  cookie: {
    refreshName: 'codivia_rt',
    path: '/api/v1/auth',
    secure: isProduction,
    sameSite: process.env.COOKIE_SAME_SITE || (isProduction ? 'none' : 'lax'),
    domain: process.env.COOKIE_DOMAIN || undefined,
  },

  security: {
    bcryptRounds: 12,
    refreshReuseGraceSeconds: 10,
    authRateLimitWindowMinutes: 15,
    authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
  },

  // The Codivia tool: its web address (links for students) and its API (emails, unlocking charts).
  // apiKey is shared: the same value as HOME_API_KEY in the tool's backend.
  tool: {
    appUrl: readTrimmed('CODIVIA_TOOL_URL').replace(/\/+$/, ''),
    chooseChartsPath: '/choose-charts', // the tool's page where buyers pick their charts
    apiUrl: readTrimmed('CODIVIA_TOOL_API_URL').replace(/\/+$/, ''),
    apiKey: readTrimmed('CODIVIA_TOOL_API_KEY'),
    timeoutMs: parseNumber(process.env.CODIVIA_TOOL_TIMEOUT_MS, 10000),
  },

  razorpay: {
    keyId: readTrimmed('RAZORPAY_KEY_ID'),
    keySecret: readTrimmed('RAZORPAY_KEY_SECRET'),
    webhookSecret: readTrimmed('RAZORPAY_WEBHOOK_SECRET'),
    requestTimeoutMs: parseNumber(process.env.RAZORPAY_REQUEST_TIMEOUT_MS, 15000),
  },

  payment: {
    currency: (readTrimmed('PAYMENT_CURRENCY') || 'INR').toUpperCase(),
    businessName: readTrimmed('PAYMENT_BUSINESS_NAME') || 'Codivia',
    themeColor: readTrimmed('PAYMENT_THEME_COLOR') || '#F26722',
    logoUrl: readTrimmed('PAYMENT_LOGO_URL'),
    receiptPrefix: readTrimmed('PAYMENT_RECEIPT_PREFIX') || 'cdv',
    orderTtlMinutes: parseNumber(process.env.PAYMENT_ORDER_TTL_MINUTES, 30),
    captureAuthorized: parseBoolean(process.env.PAYMENT_CAPTURE_AUTHORIZED, true),
    reconcileThrottleSeconds: parseNumber(process.env.PAYMENT_RECONCILE_THROTTLE_SECONDS, 5),
    reconcileIntervalMinutes: parseNumber(process.env.PAYMENT_RECONCILE_INTERVAL_MINUTES, 5),
    reconcileBatchSize: parseNumber(process.env.PAYMENT_RECONCILE_BATCH_SIZE, 50),
    webhookEventRetentionDays: parseNumber(process.env.PAYMENT_WEBHOOK_RETENTION_DAYS, 30),
    rateLimit: {
      windowMinutes: parseNumber(process.env.PAYMENT_RATE_LIMIT_WINDOW_MINUTES, 10),
      orderMax: parseNumber(process.env.PAYMENT_ORDER_RATE_LIMIT_MAX, 15),
      verifyMax: parseNumber(process.env.PAYMENT_VERIFY_RATE_LIMIT_MAX, 30),
      statusMax: parseNumber(process.env.PAYMENT_STATUS_RATE_LIMIT_MAX, 120),
    },
  },
});

module.exports = env;
