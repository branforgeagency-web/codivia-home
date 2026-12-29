const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const HTTP_STATUS = require('../constants/httpStatus');
const ERROR_CODES = require('../constants/errorCodes');
const { VERIFY_LIMITS } = require('../constants/certificateConstants');

const createLimiter = ({ windowMinutes, max, message, keyGenerator, onlyFailures = false }) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: onlyFailures,
    ...(keyGenerator ? { keyGenerator } : {}),
    handler: (req, res) =>
      res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
        success: false,
        code: HTTP_STATUS.TOO_MANY_REQUESTS,
        errorCode: ERROR_CODES.RATE_LIMITED,
        message,
      }),
  });

const authLimiter = createLimiter({
  windowMinutes: env.security.authRateLimitWindowMinutes,
  max: env.security.authRateLimitMax,
  message: 'Too many attempts. Please wait a few minutes and try again.',
});

const refreshLimiter = createLimiter({
  windowMinutes: 1,
  max: 30,
  message: 'Too many session refresh requests. Please slow down.',
});

// Payment limiters run after `protect`, so they are keyed by account rather than IP:
// one user cannot hammer the gateway from many IPs, and shared IPs (offices, colleges) do not block each other.
const byUser = (req) => `user:${req.user._id.toString()}`;

const paymentLimiter = (max, message) =>
  createLimiter({ windowMinutes: env.payment.rateLimit.windowMinutes, max, message, keyGenerator: byUser });

const paymentOrderLimiter = paymentLimiter(
  env.payment.rateLimit.orderMax,
  'Too many checkout attempts. Please wait a few minutes before trying again.'
);

const paymentVerifyLimiter = paymentLimiter(
  env.payment.rateLimit.verifyMax,
  'Too many verification requests. Please wait a moment.'
);

const paymentStatusLimiter = paymentLimiter(
  env.payment.rateLimit.statusMax,
  'Too many status checks. Please wait a moment.'
);

const certificateLimiter = createLimiter({
  windowMinutes: VERIFY_LIMITS.windowMinutes,
  max: VERIFY_LIMITS.maxPerVisitor,
  message: 'Too many certificate checks. Please try again in 15 minutes.',
});

const certificateMissLimiter = createLimiter({
  windowMinutes: VERIFY_LIMITS.windowMinutes,
  max: VERIFY_LIMITS.maxFailedPerVisitor,
  onlyFailures: true,
  message: 'Too many checks without a match. Please try again in 15 minutes.',
});

// Runs after validation. Counts unknown IDs too, so it does not show which IDs exist.
const certificateStudentLimiter = createLimiter({
  windowMinutes: VERIFY_LIMITS.studentWindowMinutes,
  max: VERIFY_LIMITS.maxFailedPerStudent,
  onlyFailures: true,
  keyGenerator: (req) => `student:${req.validated.studentId}`,
  message: 'Too many failed checks for this student ID. Use the certificate number, or try again in an hour.',
});

module.exports = {
  createLimiter,
  authLimiter,
  refreshLimiter,
  paymentOrderLimiter,
  paymentVerifyLimiter,
  paymentStatusLimiter,
  certificateLimiter,
  certificateMissLimiter,
  certificateStudentLimiter,
};
