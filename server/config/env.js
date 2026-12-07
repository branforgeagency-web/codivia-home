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
    ...parseList(process.env.CLIENT_URL),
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

  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
  },
});

module.exports = env;
