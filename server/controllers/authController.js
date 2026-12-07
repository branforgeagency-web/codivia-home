const authService = require('../services/authService');
const { buildUserProfile } = require('../services/enrolmentService');
const asyncHandler = require('../utils/asyncHandler');
const HTTP_STATUS = require('../constants/httpStatus');
const { sendSuccess } = require('../utils/apiResponse');
const { getClientContext } = require('../utils/requestContext');
const { setRefreshCookie, clearRefreshCookie, readRefreshCookie } = require('../utils/cookieUtils');

const toIsoString = (value) => (value ? new Date(value).toISOString() : null);

const buildSessionPayload = async (user, tokens) => ({
  user: await buildUserProfile(user),
  tokens: {
    access: {
      token: tokens.accessToken,
      expiresAt: toIsoString(tokens.accessTokenExpiresAt),
    },
    refresh: {
      token: tokens.refreshToken,
      expiresAt: toIsoString(tokens.refreshTokenExpiresAt),
    },
  },
});

const readRefreshToken = (req) => req.validated?.refreshToken || req.body?.refreshToken || readRefreshCookie(req);

const startSession = async (res, { user, tokens }, { statusCode, message }) => {
  setRefreshCookie(res, tokens.refreshToken, {
    expiresAt: tokens.refreshTokenExpiresAt,
    persistent: tokens.persistent,
  });
  return sendSuccess(res, { statusCode, message, data: await buildSessionPayload(user, tokens) });
};

const register = asyncHandler(async (req, res) => {
  const session = await authService.register(req.validated, getClientContext(req));
  return startSession(res, session, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Account created successfully. Welcome to Codivia!',
  });
});

const login = asyncHandler(async (req, res) => {
  const session = await authService.login(req.validated, getClientContext(req));
  return startSession(res, session, {
    statusCode: HTTP_STATUS.OK,
    message: 'Signed in successfully.',
  });
});

const refresh = asyncHandler(async (req, res) => {
  try {
    const session = await authService.refreshSession(readRefreshToken(req), getClientContext(req));
    return startSession(res, session, { statusCode: HTTP_STATUS.OK, message: 'Session refreshed.' });
  } catch (error) {
    clearRefreshCookie(res);
    throw error;
  }
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(readRefreshToken(req));
  clearRefreshCookie(res);
  return sendSuccess(res, { message: 'Signed out successfully.' });
});

const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAllDevices(req.user._id);
  clearRefreshCookie(res);
  return sendSuccess(res, { message: 'Signed out from all devices.' });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user._id);
  return sendSuccess(res, { message: 'Profile loaded.', data: { user: await buildUserProfile(user) } });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  getMe,
};
