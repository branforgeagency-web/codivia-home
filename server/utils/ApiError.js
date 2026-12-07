const HTTP_STATUS = require('../constants/httpStatus');
const ERROR_CODES = require('../constants/errorCodes');

class ApiError extends Error {
  constructor(statusCode, message, code = ERROR_CODES.INTERNAL_ERROR, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }

  static badRequest(message, code = ERROR_CODES.VALIDATION_FAILED, details) {
    return new ApiError(HTTP_STATUS.BAD_REQUEST, message, code, details);
  }

  static unauthorized(message = 'Authentication required.', code = ERROR_CODES.ACCESS_TOKEN_INVALID) {
    return new ApiError(HTTP_STATUS.UNAUTHORIZED, message, code);
  }

  static forbidden(message = 'You do not have permission to perform this action.') {
    return new ApiError(HTTP_STATUS.FORBIDDEN, message, 'FORBIDDEN');
  }

  static notFound(message = 'Resource not found.', code = ERROR_CODES.ROUTE_NOT_FOUND) {
    return new ApiError(HTTP_STATUS.NOT_FOUND, message, code);
  }

  static conflict(message, code) {
    return new ApiError(HTTP_STATUS.CONFLICT, message, code);
  }

  static badGateway(message, code = ERROR_CODES.PAYMENT_GATEWAY_ERROR) {
    return new ApiError(HTTP_STATUS.BAD_GATEWAY, message, code);
  }

  static serviceUnavailable(message, code) {
    return new ApiError(HTTP_STATUS.SERVICE_UNAVAILABLE, message, code);
  }
}

module.exports = ApiError;
