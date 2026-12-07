const crypto = require('crypto');

const hmacSha256Hex = (secret, payload) => crypto.createHmac('sha256', secret).update(payload).digest('hex');

const sha256Hex = (payload) => crypto.createHash('sha256').update(payload).digest('hex');

// Constant-time comparison so signature checks do not leak information through timing.
const timingSafeEqualStrings = (expected, received) => {
  if (typeof expected !== 'string' || typeof received !== 'string') return false;
  const left = Buffer.from(expected, 'utf8');
  const right = Buffer.from(received, 'utf8');
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};

const randomToken = (bytes = 12) => crypto.randomBytes(bytes).toString('hex');

module.exports = { hmacSha256Hex, sha256Hex, timingSafeEqualStrings, randomToken };
