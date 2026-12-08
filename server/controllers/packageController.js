const packageService = require('../services/packageService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const sendFresh = (res, message, data) => {
  res.set('Cache-Control', 'no-cache');
  return sendSuccess(res, { message, data });
};

const listPackages = asyncHandler(async (req, res) =>
  sendFresh(res, 'Packages loaded.', await packageService.listActivePackages(req.validated))
);

const listDepartments = asyncHandler(async (req, res) =>
  sendFresh(res, 'Departments loaded.', await packageService.listDepartmentsWithPackages())
);

const listPublicDepartments = asyncHandler(async (req, res) =>
  sendFresh(res, 'Departments loaded.', await packageService.listPublicDepartments())
);

const getDepartmentPackages = asyncHandler(async (req, res) =>
  sendFresh(res, 'Department packages loaded.', await packageService.getDepartmentPackages(req.validated.deptId))
);

module.exports = { listPackages, listDepartments, listPublicDepartments, getDepartmentPackages };
