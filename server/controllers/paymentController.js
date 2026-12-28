const paymentService = require('../services/paymentService');
const env = require('../config/env');
const gateway = require('../services/razorpayGateway');
const asyncHandler = require('../utils/asyncHandler');
const HTTP_STATUS = require('../constants/httpStatus');
const { sendSuccess } = require('../utils/apiResponse');
const { PAYMENT_STATUS, toPublicStatus } = require('../constants/paymentConstants');

const PROCESSING = toPublicStatus(PAYMENT_STATUS.PROCESSING);

const sendNoStore = (res, options) => {
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, options);
};

const getConfig = (req, res) => {
  const { appUrl, chooseChartsPath } = env.tool;
  return sendNoStore(res, {
    message: 'Payment configuration loaded.',
    data: { enabled: gateway.isConfigured(), appUrl: appUrl ? appUrl + chooseChartsPath : null },
  });
};

const getQuote = asyncHandler(async (req, res) => {
  const quote = await paymentService.getQuote({ user: req.user, ...req.validated });
  return sendNoStore(res, { message: 'Price loaded.', data: { quote } });
});

const createOrder = asyncHandler(async (req, res) => {
  const data = await paymentService.createCheckoutOrder({ user: req.user, ...req.validated });
  return sendNoStore(res, { statusCode: HTTP_STATUS.CREATED, message: 'Checkout order ready.', data });
});

const verifyPayment = asyncHandler(async (req, res) => {
  const payment = await paymentService.verifyCheckoutPayment({ user: req.user, ...req.validated });
  const isProcessing = payment.status === PROCESSING;
  return sendNoStore(res, {
    statusCode: isProcessing ? HTTP_STATUS.ACCEPTED : HTTP_STATUS.OK,
    message: isProcessing
      ? 'Payment received. We are confirming it with the bank.'
      : 'Payment verified successfully.',
    data: { payment },
  });
});

const getOrderStatus = asyncHandler(async (req, res) => {
  const payment = await paymentService.getOrderStatus({ user: req.user, orderId: req.validated.orderId });
  return sendNoStore(res, { message: 'Order status loaded.', data: { payment } });
});

const recordAttempt = asyncHandler(async (req, res) => {
  const payment = await paymentService.recordCheckoutAttempt({ user: req.user, ...req.validated });
  return sendNoStore(res, { message: 'Checkout update recorded.', data: { payment } });
});

const listPurchases = asyncHandler(async (req, res) => {
  const purchases = await paymentService.listPurchases({ user: req.user });
  return sendNoStore(res, { message: 'Purchases loaded.', data: { purchases } });
});


const handleWebhook = asyncHandler(async (req, res) => {
  const result = await paymentService.handleWebhook({
    rawBody: req.body,
    signature: req.get('x-razorpay-signature'),
    eventId: req.get('x-razorpay-event-id'),
  });
  return res.status(HTTP_STATUS.OK).json({ success: true, ...result });
});

module.exports = {
  getConfig,
  getQuote,
  createOrder,
  verifyPayment,
  getOrderStatus,
  recordAttempt,
  listPurchases,
  handleWebhook,
};
