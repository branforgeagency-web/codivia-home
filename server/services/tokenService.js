const env = require('../config/env');
const RefreshToken = require('../models/RefreshToken');
const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');
const {
  generateTokenId,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  getAccessTokenExpiry,
  getRefreshTokenExpiryDate,
} = require('../utils/tokenUtils');

const invalidRefreshError = () =>
  ApiError.unauthorized('Your session has expired. Please sign in again.', ERROR_CODES.REFRESH_TOKEN_INVALID);

const createRefreshToken = async ({ user, familyId = generateTokenId(), persistent, context }) => {
  const tokenId = generateTokenId();
  const refreshToken = signRefreshToken({ userId: user._id, tokenId, familyId });
  const expiresAt = getRefreshTokenExpiryDate();

  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    familyId,
    persistent,
    expiresAt,
    ip: context?.ip,
    userAgent: context?.userAgent,
  });

  return { refreshToken, refreshTokenExpiresAt: expiresAt };
};

const issueTokenPair = async ({ user, familyId, persistent = true, context }) => {
  const accessToken = signAccessToken(user);
  const { refreshToken, refreshTokenExpiresAt } = await createRefreshToken({
    user,
    familyId,
    persistent,
    context,
  });

  return {
    accessToken,
    accessTokenExpiresAt: getAccessTokenExpiry(accessToken),
    refreshToken,
    refreshTokenExpiresAt,
    persistent,
  };
};

const revokeFamily = (familyId, reason) =>
  RefreshToken.updateMany({ familyId, revokedAt: null }, { revokedAt: new Date(), revokedReason: reason });

const handleRevokedTokenPresented = async (tokenHash) => {
  const existing = await RefreshToken.findOne({ tokenHash }).lean();
  if (!existing) throw invalidRefreshError();

  const revokedAgoSeconds = (Date.now() - new Date(existing.revokedAt).getTime()) / 1000;
  const isConcurrentRotation =
    existing.revokedReason === 'rotated' && revokedAgoSeconds <= env.security.refreshReuseGraceSeconds;

  if (!isConcurrentRotation) {
    await revokeFamily(existing.familyId, 'reuse_detected');
    throw ApiError.unauthorized(
      'Session security check failed. Please sign in again.',
      ERROR_CODES.REFRESH_TOKEN_REUSED
    );
  }

  throw invalidRefreshError();
};

const rotateRefreshToken = async ({ refreshToken, context, loadUser }) => {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw invalidRefreshError();
  }

  const tokenHash = hashToken(refreshToken);
  const current = await RefreshToken.findOneAndUpdate(
    { tokenHash, revokedAt: null, expiresAt: { $gt: new Date() } },
    { revokedAt: new Date(), revokedReason: 'rotated' },
    { new: false }
  );

  if (!current) {
    await handleRevokedTokenPresented(tokenHash);
  }

  const user = await loadUser(payload.sub);
  if (!user || user.changedPasswordAfter(payload.iat)) {
    await revokeFamily(current.familyId, 'logout');
    throw invalidRefreshError();
  }

  const tokens = await issueTokenPair({
    user,
    familyId: current.familyId,
    persistent: current.persistent,
    context,
  });

  return { user, tokens };
};

const revokeRefreshToken = async (refreshToken) => {
  if (!refreshToken) return;
  const existing = await RefreshToken.findOne({ tokenHash: hashToken(refreshToken) }).lean();
  if (existing) await revokeFamily(existing.familyId, 'logout');
};

const revokeAllUserTokens = (userId) =>
  RefreshToken.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date(), revokedReason: 'logout_all' });

module.exports = {
  issueTokenPair,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllUserTokens,
};
