const crypto = require('crypto');
const mongoose = require('mongoose');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');
const asyncHandler = require('../utils/asyncHandler');

const KEY_HEADER = 'x-api-key';
const USER_HEADER = 'x-user-id';

const digest = (value) => crypto.createHash('sha256').update(String(value)).digest();

// Server-to-server calls from the Codivia tool, on behalf of the student it has signed in.
// Off (503) until CODIVIA_TOOL_API_KEY is set. Used in place of `protect`.
const integrationAuth = asyncHandler(async (req, res, next) => {
  if (!env.tool.apiKey) throw ApiError.serviceUnavailable('Integration is not configured.', ERROR_CODES.INTEGRATION_OFF);
  if (!crypto.timingSafeEqual(digest(req.get(KEY_HEADER) || ''), digest(env.tool.apiKey))) {
    throw ApiError.unauthorized('Invalid integration key.');
  }
  const userId = req.get(USER_HEADER) || '';
  const user = mongoose.isValidObjectId(userId) ? await User.findActiveById(userId) : null;
  if (!user) throw ApiError.unauthorized('This account is not active.', ERROR_CODES.USER_NOT_FOUND);
  req.user = user;
  next();
});

module.exports = { integrationAuth };
