const express = require('express');
const certificateController = require('../controllers/certificateController');
const validate = require('../middleware/validate');
const { certificateLimiter, certificateMissLimiter, certificateStudentLimiter } = require('../middleware/rateLimiter');
const { verifyByNumberSchema, verifyByStudentSchema } = require('../validators/certificateValidators');

const router = express.Router();

// Public: employers check a certificate without an account.
// POST, so names and IDs stay out of URLs, browser history and access logs.
router.use(certificateLimiter, certificateMissLimiter);
router.post('/verify/number', validate(verifyByNumberSchema), certificateController.verifyByNumber);
router.post('/verify/student', validate(verifyByStudentSchema), certificateStudentLimiter, certificateController.verifyByStudent);

module.exports = router;
