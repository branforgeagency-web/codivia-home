const mongoose = require('mongoose');
const COLLECTIONS = require('../constants/collections');

const counterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  {
    versionKey: false,
    autoIndex: false,
    autoCreate: false,
  }
);

module.exports = mongoose.model('Counter', counterSchema, COLLECTIONS.COUNTERS);
