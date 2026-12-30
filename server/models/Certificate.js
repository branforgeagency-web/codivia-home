const mongoose = require('mongoose');
const COLLECTIONS = require('../constants/collections');

// Read-only: the Codivia tool issues certificates and owns the indexes.
const certificateSchema = new mongoose.Schema(
  {
    certificateNo: String, // CDV-2026-7F3K9QXM
    studentName: String,
    studentCode: String, // STU-00001
    kind: String, // coding (also when missing) | billing
    deptName: String,
    elements: [String],
    worked: Number,
    avg: Number,
    issuedAt: Date,
  },
  {
    autoIndex: false,
    autoCreate: false,
  }
);

module.exports = mongoose.model('Certificate', certificateSchema, COLLECTIONS.CERTIFICATES);
