const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const signOptions = (expiresIn) => ({
  expiresIn,
  issuer: env.jwt.issuer,
  audience: env.jwt.audience,
});

const verifyOptions = {
  issuer: env.jwt.issuer,
  audience: env.jwt.audience,
};

const generateTokenId = () => crypto.randomUUID();

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const signAccessToken = (user) =>
  jwt.sign(
    { sub: user._id.toString(), role: user.role, type: 'access' },
    env.jwt.accessSecret,
    signOptions(env.jwt.accessExpiresIn)
  );

const signRefreshToken = ({ userId, tokenId, familyId }) =>
  jwt.sign(
    { sub: userId.toString(), jti: tokenId, fam: familyId, type: 'refresh' },
    env.jwt.refreshSecret,
    signOptions(`${env.jwt.refreshExpiresInDays}d`)
  );

const verifyAccessToken = (token) => {
  const payload = jwt.verify(token, env.jwt.accessSecret, verifyOptions);
  if (payload.type !== 'access') throw new jwt.JsonWebTokenError('Invalid token type');
  return payload;
};

const verifyRefreshToken = (token) => {
  const payload = jwt.verify(token, env.jwt.refreshSecret, verifyOptions);
  if (payload.type !== 'refresh') throw new jwt.JsonWebTokenError('Invalid token type');
  return payload;
};

const getAccessTokenExpiry = (token) => {
  const decoded = jwt.decode(token);
  return decoded?.exp ? decoded.exp * 1000 : null;
};

const getRefreshTokenExpiryDate = () => new Date(Date.now() + env.jwt.refreshExpiresInDays * DAY_IN_MS);

module.exports = {
  generateTokenId,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  getAccessTokenExpiry,
  getRefreshTokenExpiryDate,
};
