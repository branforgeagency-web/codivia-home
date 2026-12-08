const mongoose = require('mongoose');
const COLLECTIONS = require('../constants/collections');

const { ObjectId } = mongoose.Schema.Types;

const packageSchema = new mongoose.Schema(
  {
    name: String,
    badge: String,
    dept: String,
    chartCount: Number,
    level: String,
    price: Number,
    mrp: Number,
    description: String,
    highlightNote: String,
    features: [String],
    accessDays: Number,
    ctaLabel: String,
    footnote: String,
    featured: Boolean,
    order: Number,
    status: String,
    deletedAt: Date,
    deletedBy: ObjectId,
    createdBy: ObjectId,
    updatedBy: ObjectId,
  },
  {
    timestamps: true,
    autoIndex: false,
    autoCreate: false,
  }
);

module.exports = mongoose.model('Package', packageSchema, COLLECTIONS.PACKAGES);
