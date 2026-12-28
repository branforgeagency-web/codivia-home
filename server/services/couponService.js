const Coupon = require('../models/Coupon');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');
const { PAYMENT_STATUS, GATEWAY_LIMITS } = require('../constants/paymentConstants');
const { COUPON_TYPE } = require('../constants/couponConstants');

// The only place a coupon is checked, for the website and for Buy Charts in the Codivia tool.

const MIN_PAYABLE = GATEWAY_LIMITS.MIN_AMOUNT_SUBUNITS / GATEWAY_LIMITS.CURRENCY_SUBUNIT_FACTOR;

const invalid = (message) => ApiError.badRequest(message, ERROR_CODES.COUPON_INVALID, [{ field: 'couponCode', message }]);

// Whole rupees off. The gateway cannot take less than MIN_PAYABLE, so a 100% coupon still leaves that.
const discountFor = (coupon, price) => {
  const off = coupon.type === COUPON_TYPE.PERCENT ? Math.round((price * coupon.value) / 100) : coupon.value;
  return Math.max(0, Math.min(off, price - MIN_PAYABLE));
};

const assertWithinDates = (coupon, now) => {
  if (coupon.startsAt && coupon.startsAt > now) throw invalid('This coupon is not active yet.');
  if (coupon.endsAt && coupon.endsAt <= now) throw invalid('This coupon has expired.');
};

// Paid orders use a coupon up; an open order holds it until it is paid or expires. The student's own
// unpaid orders are not counted before checkout (they are closed first), so nobody blocks themselves.
const assertWithinLimits = async (coupon, userId, { exceptPaymentId = null, countOwnOpen = false } = {}) => {
  const used = { 'coupon.id': coupon._id, ...(exceptPaymentId ? { _id: { $ne: exceptPaymentId } } : {}) };
  const settled = { status: { $in: [PAYMENT_STATUS.PAID, PAYMENT_STATUS.PROCESSING] } };
  const open = { status: PAYMENT_STATUS.CREATED, expiresAt: { $gt: new Date() } };

  if (coupon.maxUsesPerStudent) {
    const own = await Payment.countDocuments({ ...used, user: userId, ...(countOwnOpen ? { $or: [settled, open] } : settled) });
    if (own >= coupon.maxUsesPerStudent) throw invalid('You have already used this coupon.');
  }
  if (coupon.maxUses) {
    const othersOpen = countOwnOpen ? open : { ...open, user: { $ne: userId } };
    const total = await Payment.countDocuments({ ...used, $or: [settled, othersOpen] });
    if (total >= coupon.maxUses) throw invalid('This coupon has been fully used.');
  }
};

// → { price, discount, amount, coupon } in rupees; coupon is null when no code was entered.
const priceWithCoupon = async ({ price, code, userId }) => {
  if (!code) return { price, discount: 0, amount: price, coupon: null };

  const coupon = await Coupon.findOne({ code, deletedAt: null }).lean();
  if (!coupon || !coupon.isActive) throw invalid('This coupon code is not valid.');
  assertWithinDates(coupon, new Date());
  if (coupon.minAmount && price < coupon.minAmount) throw invalid(`This coupon needs an order of at least ₹${coupon.minAmount}.`);
  await assertWithinLimits(coupon, userId);

  const discount = discountFor(coupon, price);
  if (!discount) throw invalid('This coupon does not reduce the price of this order.');
  return { price, discount, amount: price - discount, coupon };
};

module.exports = { priceWithCoupon, assertWithinLimits, discountFor };
