const mongoose = require('mongoose');
const COLLECTIONS = require('../constants/collections');

// Read-only view of the portal's chart bank. The home site only counts charts; it never writes them.
const chartSchema = new mongoose.Schema(
  {
    _id: String,
    dept: String,
    position: Number,
    difficulty: String,
  },
  {
    autoIndex: false,
    autoCreate: false,
    strict: false,
  }
);

module.exports = mongoose.model('Chart', chartSchema, COLLECTIONS.CHARTS);
