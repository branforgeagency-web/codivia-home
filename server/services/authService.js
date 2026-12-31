const bcrypt = require('bcryptjs');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');
const HTTP_STATUS = require('../constants/httpStatus');
const { USER_ROLES, USER_STATUS } = require('../constants/userConstants');
const tokenService = require('./tokenService');
const { nextStudentId } = require('./counterService');
const { notifySignUp } = require('./toolService');

const TIMING_SAFE_DUMMY_HASH = bcrypt.hashSync('codivia-timing-safe-placeholder', env.security.bcryptRounds);

const invalidCredentials = () =>
  ApiError.unauthorized('Invalid email or password.', ERROR_CODES.INVALID_CREDENTIALS);

const accountInactive = () =>
  new ApiError(HTTP_STATUS.FORBIDDEN, 'Your account is not active. Please contact support.', ERROR_CODES.ACCOUNT_INACTIVE);

const register = async ({ name, email, password, phone, organization, organizationType }, context) => {
  // A deleted account keeps its email: it must not block (or answer for) a new one.
  const exists = await User.exists({ email, deletedAt: null });
  if (exists) {
    throw ApiError.conflict('An account with this email already exists. Please sign in.', ERROR_CODES.EMAIL_IN_USE);
  }

  const user = await User.create({
    name,
    email,
    password,
    phone,
    organization,
    organizationType: organization ? organizationType : null,
    role: USER_ROLES.STUDENT,
    status: USER_STATUS.ACTIVE,
    studentId: await nextStudentId(),
    passwordChangedAt: new Date(),
    lastLoginAt: new Date(),
  });
  notifySignUp(user._id, password); // welcome email; not awaited

  const tokens = await tokenService.issueTokenPair({ user, persistent: true, context });
  return { user, tokens };
};

const login = async ({ email, password, rememberMe = true }, context) => {
  const user = await User.findOne({ email, deletedAt: null }).select('+password');
  const isValid = user
    ? await user.matchPassword(password)
    : await bcrypt.compare(password, TIMING_SAFE_DUMMY_HASH).then(() => false);

  if (!isValid) throw invalidCredentials();
  if (!user.isActive()) throw accountInactive();

  user.lastLoginAt = new Date();
  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: user.lastLoginAt } });

  const tokens = await tokenService.issueTokenPair({ user, persistent: rememberMe, context });
  return { user, tokens };
};

const refreshSession = async (refreshToken, context) => {
  if (!refreshToken) {
    throw ApiError.unauthorized('No active session.', ERROR_CODES.REFRESH_TOKEN_MISSING);
  }
  return tokenService.rotateRefreshToken({ refreshToken, context, loadUser: (id) => User.findActiveById(id) });
};

const logout = (refreshToken) => tokenService.revokeRefreshToken(refreshToken);

const logoutAllDevices = (userId) => tokenService.revokeAllUserTokens(userId);

const getProfile = async (userId) => {
  const user = await User.findActiveById(userId);
  if (!user) throw ApiError.notFound('User not found.', ERROR_CODES.USER_NOT_FOUND);
  return user;
};

module.exports = {
  register,
  login,
  refreshSession,
  logout,
  logoutAllDevices,
  getProfile,
};
