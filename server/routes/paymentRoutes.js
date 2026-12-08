const express = require('express');
const paymentController = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { paymentOrderLimiter, paymentVerifyLimiter, paymentStatusLimiter } = require('../middleware/rateLimiter');
const {
  createOrderSchema,
  verifyPaymentSchema,
  orderParamsSchema,
  packageParamsSchema,
  recordAttemptSchema,
} = require('../validators/paymentValidators');
const { PAYMENT_ROUTE_PATHS } = require('../constants/paymentConstants');

const router = express.Router();

router.get('/config', paymentController.getConfig);

// Signed by Razorpay and read as a raw Buffer (see app.js); never behind user auth.
router.post(PAYMENT_ROUTE_PATHS.WEBHOOK, paymentController.handleWebhook);

router.use(protect);

router.post('/orders', paymentOrderLimiter, validate(createOrderSchema), paymentController.createOrder);
router.get('/orders/:orderId', paymentStatusLimiter, validate(orderParamsSchema, 'params'), paymentController.getOrderStatus);
router.post(
  '/orders/:orderId/attempts',
  paymentStatusLimiter,
  validate(orderParamsSchema, 'params'),
  validate(recordAttemptSchema),
  paymentController.recordAttempt
);
router.post('/verify', paymentVerifyLimiter, validate(verifyPaymentSchema), paymentController.verifyPayment);
router.get('/purchases', paymentStatusLimiter, paymentController.listPurchases);
// Chart blocks of a package (1–30, 31–60, ...) with what this student already holds.
router.get(
  '/packages/:packageId/blocks',
  paymentStatusLimiter,
  validate(packageParamsSchema, 'params'),
  paymentController.getPackageBlocks
);

module.exports = router;
