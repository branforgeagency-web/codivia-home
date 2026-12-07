const HTTP_STATUS = require('../constants/httpStatus');

const sendSuccess = (res, { statusCode = HTTP_STATUS.OK, message = 'OK', data = {} } = {}) =>
  res.status(statusCode).json({
    success: true,
    message,
    ...data,
  });

module.exports = { sendSuccess };
