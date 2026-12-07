const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');

const validate = (schema, source = 'body') => (req, res, next) => {
  const input = req[source] || {};
  const errors = [];
  const cleaned = {};

  Object.entries(schema).forEach(([field, { rules = [], sanitize }]) => {
    const value = input[field];
    const message = rules.map((rule) => rule(value)).find(Boolean);

    if (message) {
      errors.push({ field, message });
      return;
    }

    cleaned[field] = sanitize ? sanitize(value) : value;
  });

  if (errors.length) {
    return next(ApiError.badRequest(errors[0].message, ERROR_CODES.VALIDATION_FAILED, errors));
  }

  req.validated = { ...(req.validated || {}), ...cleaned };
  return next();
};

module.exports = validate;
