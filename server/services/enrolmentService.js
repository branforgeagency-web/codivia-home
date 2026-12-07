const Payment = require('../models/Payment');

const PAID_STATUS = 'captured';

const hasPaidEnrolment = async (userId) => Boolean(await Payment.exists({ user: userId, status: PAID_STATUS }));

const buildUserProfile = async (user) => ({
  ...user.toPublicJSON(),
  paid: await hasPaidEnrolment(user._id),
});

module.exports = { PAID_STATUS, hasPaidEnrolment, buildUserProfile };
