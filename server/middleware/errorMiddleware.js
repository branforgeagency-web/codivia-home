const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const ERROR_CODES = require('../constants/errorCodes');

const normalizeError = (err) => {
  if (err instanceof ApiError) return err;

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    if (field === 'email') {
      return new ApiError(HTTP_STATUS.CONFLICT, 'An account with this email already exists.', ERROR_CODES.EMAIL_IN_USE);
    }
    return new ApiError(HTTP_STATUS.CONFLICT, 'This request conflicts with an existing record.', ERROR_CODES.DUPLICATE_VALUE);
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((item) => ({ field: item.path, message: item.message }));
    return ApiError.badRequest(details[0]?.message || 'Validation failed.', ERROR_CODES.VALIDATION_FAILED, details);
  }

  if (err.name === 'CastError') {
    return ApiError.badRequest(`Invalid value for ${err.path}.`);
  }

  if (err.type === 'entity.parse.failed') {
    return ApiError.badRequest('Request body contains invalid JSON.');
  }

  const status = err.statusCode || err.status || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  const message = status < 500 ? err.message : 'Something went wrong. Please try again later.';
  return new ApiError(status, message, ERROR_CODES.INTERNAL_ERROR);
};

const notFound = (req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  const error = normalizeError(err);

  if (error.statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  res.status(error.statusCode).json({
    success: false,
    code: error.statusCode,
    errorCode: error.code,
    message: error.message,
    ...(error.details ? { details: error.details } : {}),
    ...(!env.isProduction && error.statusCode >= 500 ? { stack: err.stack } : {}),
  });
};

module.exports = { notFound, errorHandler };
