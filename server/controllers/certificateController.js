const certificateService = require('../services/certificateService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const verifyWith = (lookup) =>
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'no-store');
    return sendSuccess(res, { message: 'Certificate verified.', data: await lookup(req.validated) });
  });

module.exports = {
  verifyByNumber: verifyWith(certificateService.verifyByNumber),
  verifyByStudent: verifyWith(certificateService.verifyByStudent),
};
