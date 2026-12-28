const packageService = require('../services/packageService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const sendFresh = (res, message, data) => {
  res.set('Cache-Control', 'no-cache');
  return sendSuccess(res, { message, data });
};

const listPackages = asyncHandler(async (req, res) =>
  sendFresh(res, 'Packages loaded.', await packageService.listActivePackages())
);

const listPublicDepartments = asyncHandler(async (req, res) =>
  sendFresh(res, 'Departments loaded.', await packageService.listPublicDepartments())
);

module.exports = { listPackages, listPublicDepartments };
