const mongoose = require('mongoose');
const env = require('../config/env');
const COLLECTIONS = require('../constants/collections');

const SECONDS_PER_DAY = 24 * 60 * 60;

const webhookEventSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, unique: true },
    event: { type: String, required: true },
    orderId: { type: String, default: null },
    receivedAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

webhookEventSchema.index(
  { receivedAt: 1 },
  { expireAfterSeconds: Math.max(1, env.payment.webhookEventRetentionDays) * SECONDS_PER_DAY }
);

module.exports = mongoose.model('WebhookEvent', webhookEventSchema, COLLECTIONS.PAYMENT_WEBHOOK_EVENTS);
