const COUPON_TYPE = Object.freeze({ PERCENT: 'percent', AMOUNT: 'amount' });
const COUPON_CODE_PATTERN = /^[A-Z0-9_-]{3,30}$/;

module.exports = { COUPON_TYPE, COUPON_CODE_PATTERN };
