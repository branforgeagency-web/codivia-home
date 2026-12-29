const mongoose = require('mongoose');
const COLLECTIONS = require('../constants/collections');

const departmentSchema = new mongoose.Schema(
  {
    _id: String,
    name: String,
    group: String,
    icon: String,
    description: String,
    image: mongoose.Schema.Types.Mixed,
    order: Number,
    isActive: Boolean,
    archivedAt: Date,
  },
  {
    timestamps: true,
    autoIndex: false,
    autoCreate: false,
  }
);

module.exports = mongoose.model('Department', departmentSchema, COLLECTIONS.DEPARTMENTS);
