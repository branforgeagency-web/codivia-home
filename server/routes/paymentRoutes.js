const express = require('express');
const paymentController = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { paymentOrderLimiter, paymentVerifyLimiter, paymentStatusLimiter } = require('../middleware/rateLimiter');
const {
  createOrderSchema,
  verifyPaymentSchema,
  orderParamsSchema,
  recordAttemptSchema,
} = require('../validators/paymentValidators');
const { integrationAuth } = require('../middleware/integrationMiddleware');
const { PAYMENT_ROUTE_PATHS } = require('../constants/paymentConstants');

// The same checkout for a signed-in website visitor and for the Codivia tool's server.
const buildCheckoutRouter = (authenticate) => {
  const router = express.Router();
  router.get('/config', paymentController.getConfig);
  router.use(authenticate);
  router.post('/quote', paymentVerifyLimiter, validate(createOrderSchema), paymentController.getQuote);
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
  return router;
};

const router = express.Router();
// Signed by Razorpay and read as a raw Buffer (see app.js); never behind user auth.
router.post(PAYMENT_ROUTE_PATHS.WEBHOOK, paymentController.handleWebhook);
router.use(PAYMENT_ROUTE_PATHS.INTEGRATION, buildCheckoutRouter(integrationAuth));
router.use(buildCheckoutRouter(protect));

module.exports = router;
