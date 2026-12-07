const env = require('../config/env');

const baseCookieOptions = () => ({
  httpOnly: true,
  secure: env.cookie.secure,
  sameSite: env.cookie.sameSite,
  path: env.cookie.path,
  domain: env.cookie.domain,
});

const setRefreshCookie = (res, refreshToken, { expiresAt, persistent = true }) => {
  res.cookie(env.cookie.refreshName, refreshToken, {
    ...baseCookieOptions(),
    ...(persistent ? { expires: expiresAt } : {}),
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie(env.cookie.refreshName, baseCookieOptions());
};

const readRefreshCookie = (req) => req.cookies?.[env.cookie.refreshName] || null;

module.exports = {
  setRefreshCookie,
  clearRefreshCookie,
  readRefreshCookie,
};
