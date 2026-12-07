const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../utils/tokenUtils');

const extractBearerToken = (req) => {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
};

const decodeAccessToken = (token) => {
  try {
    return verifyAccessToken(token);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw ApiError.unauthorized('Access token has expired.', ERROR_CODES.ACCESS_TOKEN_EXPIRED);
    }
    throw ApiError.unauthorized('Access token is invalid.', ERROR_CODES.ACCESS_TOKEN_INVALID);
  }
};

const protect = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw ApiError.unauthorized('Authentication required.', ERROR_CODES.ACCESS_TOKEN_MISSING);
  }

  const payload = decodeAccessToken(token);
  const user = await User.findActiveById(payload.sub);
  if (!user) {
    throw ApiError.unauthorized('The account for this session is no longer active.', ERROR_CODES.USER_NOT_FOUND);
  }
  if (user.changedPasswordAfter(payload.iat)) {
    throw ApiError.unauthorized('Password was changed. Please sign in again.', ERROR_CODES.PASSWORD_CHANGED);
  }

  req.user = user;
  next();
});

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(ApiError.forbidden());
  }
  return next();
};

module.exports = { protect, authorize };
