const mongoose = require('mongoose');
const COLLECTIONS = require('../constants/collections');
const {
  PAYMENT_STATUS,
  PAYMENT_PURPOSE,
  VERIFIED_VIA,
  ATTEMPT_OUTCOME,
} = require('../constants/paymentConstants');

const { ObjectId } = mongoose.Schema.Types;

const ONLY_WHEN_STRING = (field) => ({ partialFilterExpression: { [field]: { $type: 'string' } } });

const packageSnapshotSchema = new mongoose.Schema(
  {
    name: String,
    dept: String,
    chartCount: Number,
    // dept, level, chartStart, chartEnd: only on packs sold before 2026-12-28 (one department, fixed charts).
    level: String,
    chartStart: Number,
    chartEnd: Number,
    accessDays: Number,
    price: Number,
  },
  { _id: false }
);

// The coupon as it was when the order was made. price = before, discount = taken off (rupees).
const couponSnapshotSchema = new mongoose.Schema(
  { id: ObjectId, code: String, price: Number, discount: Number },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
  {
    outcome: { type: String, enum: Object.values(ATTEMPT_OUTCOME) },
    code: String,
    reason: String,
    at: Date,
  },
  { _id: false }
);

// The failed payment the student was emailed about; the tool reads it to write that email.
const failureNoticeSchema = new mongoose.Schema(
  { paymentId: String, method: String, reason: String, at: Date },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    package: { type: ObjectId, ref: 'Package', default: null },
    packageSnapshot: { type: packageSnapshotSchema, default: undefined },
    coupon: { type: couponSnapshotSchema, default: undefined },

    orderId: { type: String, required: true, unique: true },
    paymentId: { type: String, default: null },
    signature: { type: String, default: null, select: false },

    amount: { type: Number, required: true },
    amountSubunits: { type: Number, default: null },
    currency: { type: String, default: 'INR' },

    status: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.CREATED },
    purpose: { type: String, default: PAYMENT_PURPOSE.PACKAGE_PURCHASE },
    receipt: { type: String, required: true },

    // Present only while the order is open: a unique index on it guarantees a single
    // open order per user + package, so repeated clicks, tabs or retries reuse one order.
    openOrderKey: { type: String, default: undefined },

    expiresAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    accessExpiresAt: { type: Date, default: null },
    refundedAt: { type: Date, default: null },
    processingSince: { type: Date, default: null },
    lastReconciledAt: { type: Date, default: null },

    verifiedVia: { type: String, enum: [...Object.values(VERIFIED_VIA), null], default: null },
    method: { type: String, default: null },
    attempts: { type: Number, default: 0 },
    invalidSignatureCount: { type: Number, default: 0 },
    lastAttempt: { type: attemptSchema, default: undefined },
    failureReason: { type: String, default: null },
    failureNotice: { type: failureNoticeSchema, default: undefined }, // set once per order

    notes: { type: Map, of: String, default: {} },
  },
  { timestamps: true }
);

paymentSchema.index({ openOrderKey: 1 }, { unique: true, ...ONLY_WHEN_STRING('openOrderKey') });
paymentSchema.index({ paymentId: 1 }, { unique: true, ...ONLY_WHEN_STRING('paymentId') });
paymentSchema.index({ user: 1, status: 1, package: 1 });
paymentSchema.index({ status: 1, expiresAt: 1 });
paymentSchema.index({ 'coupon.id': 1, status: 1 }, { partialFilterExpression: { 'coupon.id': { $exists: true } } });

module.exports = mongoose.model('Payment', paymentSchema, COLLECTIONS.PAYMENTS);
