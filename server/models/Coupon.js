const mongoose = require('mongoose');
const COLLECTIONS = require('../constants/collections');

// Coupons are created by the admin in the Codivia tool (same database). Read only here.
const couponSchema = new mongoose.Schema(
  {
    code: String, // upper case
    type: String, // percent | amount
    value: Number,
    minAmount: Number, // rupees; null = none
    startsAt: Date,
    endsAt: Date,
    maxUses: Number, // null = no limit
    maxUsesPerStudent: Number, // null = no limit
    isActive: Boolean,
    deletedAt: Date,
  },
  { timestamps: true, autoIndex: false, autoCreate: false }
);

module.exports = mongoose.model('Coupon', couponSchema, COLLECTIONS.COUPONS);
