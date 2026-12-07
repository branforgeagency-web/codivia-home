const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const HTTP_STATUS = require('../constants/httpStatus');
const { PAID_STATUS, hasPaidEnrolment, buildUserProfile } = require('../services/enrolmentService');

const ENROLMENT_PRICE_INR = 8999;
const ENROLMENT_PURPOSE = 'codivia_enrolment_all_22_depts';

const getRazorpayClient = () => {
  if (!env.razorpay.keyId || !env.razorpay.keySecret) {
    throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Payment gateway is not configured.', 'PAYMENT_NOT_CONFIGURED');
  }
  return new Razorpay({ key_id: env.razorpay.keyId, key_secret: env.razorpay.keySecret });
};

const signHmac = (secret, payload) => crypto.createHmac('sha256', secret).update(payload).digest('hex');

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};

const createOrder = asyncHandler(async (req, res) => {
  const { user } = req;

  if (await hasPaidEnrolment(user._id)) {
    throw ApiError.badRequest('Account is already enrolled in Codivia Pro.', 'ALREADY_ENROLLED');
  }

  const receipt = `codivia_${user._id}_${Date.now()}`;
  const order = await getRazorpayClient().orders.create({
    amount: ENROLMENT_PRICE_INR * 100,
    currency: 'INR',
    receipt,
    notes: {
      userId: user._id.toString(),
      userEmail: user.email,
      userName: user.name,
      purpose: ENROLMENT_PURPOSE,
    },
  });

  await Payment.create({
    user: user._id,
    orderId: order.id,
    amount: ENROLMENT_PRICE_INR,
    currency: 'INR',
    status: 'created',
    purpose: ENROLMENT_PURPOSE,
    receipt,
    notes: { userEmail: user.email },
  });

  res.status(HTTP_STATUS.OK).json({
    success: true,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: env.razorpay.keyId,
  });
});

const verifyPayment = asyncHandler(async (req, res) => {
  const { orderId, paymentId, signature } = req.body || {};

  if (!orderId || !paymentId || !signature) {
    throw ApiError.badRequest('Please provide orderId, paymentId, and signature.');
  }

  const payment = await Payment.findOne({ orderId, user: req.user._id });
  if (!payment) {
    throw ApiError.notFound('Order not found for this account.', 'ORDER_NOT_FOUND');
  }

  const expected = signHmac(env.razorpay.keySecret || '', `${orderId}|${paymentId}`);
  if (!safeEqual(expected, signature)) {
    await Payment.updateOne({ _id: payment._id }, { status: 'failed', paymentId, signature });
    throw ApiError.badRequest('Payment verification failed: invalid signature.', 'INVALID_SIGNATURE');
  }

  await Payment.updateOne({ _id: payment._id }, { status: PAID_STATUS, paymentId, signature });

  res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'Payment verified successfully. Welcome to Codivia Pro!',
    paid: true,
    user: await buildUserProfile(req.user),
  });
});

const handleWebhook = async (req, res) => {
  try {
    const signature = req.get('x-razorpay-signature');
    if (!env.razorpay.webhookSecret || !signature) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({ message: 'Webhook secret or signature missing.' });
    }

    const expected = signHmac(env.razorpay.webhookSecret, JSON.stringify(req.body));
    if (!safeEqual(expected, signature)) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({ message: 'Invalid webhook signature.' });
    }

    const { event, payload } = req.body;
    const paymentEntity = payload?.payment?.entity;

    if ((event === 'payment.captured' || event === 'order.paid') && paymentEntity?.order_id) {
      await Payment.updateOne(
        { orderId: paymentEntity.order_id },
        { status: PAID_STATUS, paymentId: paymentEntity.id }
      );
    }

    return res.status(HTTP_STATUS.OK).json({ status: 'ok' });
  } catch (error) {
    console.error('[Webhook Error]', error);
    return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ message: 'Webhook processing failed.' });
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  handleWebhook,
};
