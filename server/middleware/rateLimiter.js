const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const HTTP_STATUS = require('../constants/httpStatus');
const ERROR_CODES = require('../constants/errorCodes');

const createLimiter = ({ windowMinutes, max, message }) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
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

module.exports = { createLimiter, authLimiter, refreshLimiter };
