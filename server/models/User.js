const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const COLLECTIONS = require('../constants/collections');
const { USER_ROLES, USER_STATUS } = require('../constants/userConstants');

const { ObjectId } = mongoose.Schema.Types;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(USER_ROLES), default: USER_ROLES.STUDENT },
    studentId: { type: String, default: null },
    status: { type: String, default: USER_STATUS.ACTIVE },
    phone: { type: String, default: null },
    organization: { type: String, default: null },
    organizationType: { type: String, default: null }, // college | company | other
    passwordChangedAt: { type: Date, default: Date.now },
    lastLoginAt: { type: Date, default: null },
    createdBy: { type: ObjectId, ref: 'User', default: null },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
    autoIndex: false,
    autoCreate: false,
  }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, env.security.bcryptRounds);
  return next();
});

userSchema.methods.matchPassword = function matchPassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.isActive = function isActive() {
  return this.status === USER_STATUS.ACTIVE && !this.deletedAt;
};

userSchema.methods.changedPasswordAfter = function changedPasswordAfter(tokenIssuedAtSeconds) {
  if (!this.passwordChangedAt || !tokenIssuedAtSeconds) return false;
  return Math.floor(this.passwordChangedAt.getTime() / 1000) > tokenIssuedAtSeconds;
};

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    studentId: this.studentId,
    phone: this.phone,
    organization: this.organization,
    organizationType: this.organizationType,
    status: this.status,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
  };
};

userSchema.statics.findActiveById = function findActiveById(id) {
  return this.findOne({ _id: id, status: USER_STATUS.ACTIVE, deletedAt: null });
};

module.exports = mongoose.model('User', userSchema, COLLECTIONS.USERS);
