const { hasAnyActivePurchase } = require('./paymentService');

const buildUserProfile = async (user) => ({
  ...user.toPublicJSON(),
  paid: await hasAnyActivePurchase(user._id),
});

module.exports = { buildUserProfile };
