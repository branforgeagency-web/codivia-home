const env = require('../config/env');
const Payment = require('../models/Payment');
const WebhookEvent = require('../models/WebhookEvent');
const ApiError = require('../utils/ApiError');
const ERROR_CODES = require('../constants/errorCodes');

const {
  PAYMENT_STATUS,
  OPEN_PAYMENT_STATUSES,
  SETTLED_PAYMENT_STATUSES,
  PAYMENT_PURPOSE,
  VERIFIED_VIA,
  ATTEMPT_OUTCOME,
  GATEWAY_PAYMENT_STATUS,
  WEBHOOK_EVENTS,
  GATEWAY_LIMITS,
  GATEWAY_ID_PATTERNS,
  toPublicStatus,
} = require('../constants/paymentConstants');
const gateway = require('./razorpayGateway');
const { getPurchasablePackage } = require('./packageService');
const { priceWithCoupon, assertWithinLimits } = require('./couponService');
const { notifyPurchases, notifyPaymentFailed } = require('./toolService');
const { randomToken, sha256Hex } = require('../utils/cryptoUtils');

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;
const MS_PER_DAY = 24 * 60 * MS_PER_MINUTE;
const MIN_CHECKOUT_TIMEOUT_SECONDS = 60;

/* ------------------------------------------------------------------ helpers */

const log = (level, message, details = {}) => console[level](`[Payments] ${message}`, JSON.stringify(details));

const toSubunits = (amount) => Math.round(Number(amount) * GATEWAY_LIMITS.CURRENCY_SUBUNIT_FACTOR);
const fromSubunits = (subunits) => Number(subunits) / GATEWAY_LIMITS.CURRENCY_SUBUNIT_FACTOR;
const expectedSubunits = (payment) => payment.amountSubunits ?? toSubunits(payment.amount);

// One open order per user + item (a package).
const buildOpenOrderKey = (userId, itemKey) => `${userId}:${itemKey}`;

const buildReceipt = () =>
  `${env.payment.receiptPrefix}_${Date.now().toString(36)}${randomToken(6)}`.slice(0, GATEWAY_LIMITS.RECEIPT_MAX_LENGTH);

const isDuplicateKeyError = (error, field) =>
  error?.code === 11000 && Object.keys(error.keyPattern || error.keyValue || {}).includes(field);

const isExpired = (payment, now = Date.now()) => Boolean(payment.expiresAt) && payment.expiresAt.getTime() <= now;

const clip = (value) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, GATEWAY_LIMITS.CLIENT_TEXT_MAX_LENGTH) : null;

const reload = (payment) => Payment.findById(payment._id);

const alreadyPurchasedError = () =>
  ApiError.conflict('Your earlier payment for this went through. Your charts are ready in Codivia.', ERROR_CODES.ALREADY_PURCHASED);

const paymentInProgressError = () =>
  ApiError.conflict(
    'We are still confirming your previous payment for this package. Please wait a moment and check again.',
    ERROR_CODES.PAYMENT_IN_PROGRESS
  );

/* --------------------------------------------------------------------- DTOs */


const toPaymentDTO = (payment) => {
  const isPaid = payment.status === PAYMENT_STATUS.PAID;
  return {
    orderId: payment.orderId,
    status: toPublicStatus(payment.status),
    paid: isPaid,
    packageId: payment.package ? payment.package.toString() : null,
    packageName: payment.packageSnapshot?.name || null,
    chartCount: payment.packageSnapshot?.chartCount ?? null,
    amount: fromSubunits(expectedSubunits(payment)),
    discount: payment.coupon?.discount || 0,
    couponCode: payment.coupon?.code || null,
    currency: payment.currency,
    paymentId: isPaid ? payment.paymentId : null,
    paidAt: payment.paidAt,
    accessExpiresAt: payment.accessExpiresAt,
    expiresAt: payment.expiresAt,
    lastAttempt: payment.lastAttempt?.outcome
      ? { outcome: payment.lastAttempt.outcome, reason: payment.lastAttempt.reason || null, at: payment.lastAttempt.at }
      : null,
  };
};

const describePurchase = (snapshot) =>
  [snapshot?.name, snapshot?.chartCount ? `${snapshot.chartCount} practice charts` : null].filter(Boolean).join(' · ');

const toCheckoutDTO = (payment, user) => {
  const secondsLeft = payment.expiresAt
    ? Math.floor((payment.expiresAt.getTime() - Date.now()) / MS_PER_SECOND)
    : env.payment.orderTtlMinutes * 60;

  return {
    payment: toPaymentDTO(payment),
    checkout: {
      key: env.razorpay.keyId,
      orderId: payment.orderId,
      amount: expectedSubunits(payment),
      currency: payment.currency,
      name: env.payment.businessName,
      description: describePurchase(payment.packageSnapshot),
      image: env.payment.logoUrl || null,
      themeColor: env.payment.themeColor,
      timeoutSeconds: Math.max(MIN_CHECKOUT_TIMEOUT_SECONDS, secondsLeft),
      prefill: { name: user.name || '', email: user.email || '', contact: (user.phone || '').replace(/\s/g, '') },
    },
  };
};

const toPurchaseDTO = (payment, now = Date.now()) => ({
  orderId: payment.orderId,
  packageId: payment.package ? payment.package.toString() : null,
  packageName: payment.packageSnapshot?.name || null,
  chartCount: payment.packageSnapshot?.chartCount ?? null,
  amount: fromSubunits(expectedSubunits(payment)),
  currency: payment.currency,
  paidAt: payment.paidAt,
  accessExpiresAt: payment.accessExpiresAt,
  isActive: !payment.accessExpiresAt || payment.accessExpiresAt.getTime() > now,
});

/* ----------------------------------------------------------------- queries */

const activeAccessFilter = () => ({
  status: PAYMENT_STATUS.PAID,
  $or: [{ accessExpiresAt: null }, { accessExpiresAt: { $gt: new Date() } }],
});

const hasAnyActivePurchase = async (userId) => Boolean(await Payment.exists({ user: userId, ...activeAccessFilter() }));

const findOwnedPayment = async (userId, orderId) => {
  const payment = await Payment.findOne({ orderId, user: userId });
  if (!payment) throw ApiError.notFound('We could not find this order on your account.', ERROR_CODES.ORDER_NOT_FOUND);
  return payment;
};

// What is being bought: a package, priced from our database. The snapshot has no department: the tool turns it into charts the student can use.
const loadItem = async ({ packageId }) => {
  if (!packageId) throw ApiError.badRequest('Package is required.', ERROR_CODES.VALIDATION_FAILED);
  const pkg = await getPurchasablePackage(packageId);
  return {
    key: pkg._id.toString(),
    packageId: pkg._id,
    purpose: PAYMENT_PURPOSE.PACKAGE_PURCHASE,
    snapshot: { name: pkg.name, chartCount: pkg.chartCount, accessDays: pkg.accessDays, price: pkg.price },
  };
};

// The item with its final price: { key, packageId, purpose, snapshot, price, discount, amount, coupon, amountSubunits }.
const priceItem = async ({ user, packageId, couponCode }) => {
  const item = await loadItem({ packageId });
  if (!(toSubunits(item.snapshot.price) >= GATEWAY_LIMITS.MIN_AMOUNT_SUBUNITS)) {
    log('error', 'Item has an invalid price and cannot be sold', { item: item.key, price: item.snapshot.price });
    throw ApiError.badRequest('This package cannot be purchased right now.', ERROR_CODES.PACKAGE_NOT_PURCHASABLE);
  }
  const priced = await priceWithCoupon({ price: item.snapshot.price, code: couponCode, userId: user._id });
  return { ...item, ...priced, amountSubunits: toSubunits(priced.amount) };
};

const getQuote = async (request) => {
  const { snapshot, price, discount, amount, coupon } = await priceItem(request);
  return {
    name: snapshot.name,
    chartCount: snapshot.chartCount,
    accessDays: snapshot.accessDays,
    price,
    discount,
    amount,
    couponCode: coupon ? coupon.code : null,
    currency: env.payment.currency,
  };
};

/* ------------------------------------------------------- state transitions */

const matchesOrder = (payment, gatewayPayment) =>
  gatewayPayment?.order_id === payment.orderId &&
  Number(gatewayPayment.amount) === expectedSubunits(payment) &&
  String(gatewayPayment.currency || '').toUpperCase() === payment.currency;

const flagMismatch = async (payment, gatewayPayment) => {
  log('error', 'SECURITY: gateway payment does not match the stored order', {
    orderId: payment.orderId,
    gatewayOrderId: gatewayPayment?.order_id,
    paymentId: gatewayPayment?.id,
    expectedAmount: expectedSubunits(payment),
    gatewayAmount: gatewayPayment?.amount,
    currency: gatewayPayment?.currency,
  });
  await Payment.updateOne(
    { _id: payment._id, status: { $nin: SETTLED_PAYMENT_STATUSES } },
    { $set: { status: PAYMENT_STATUS.FAILED, failureReason: ERROR_CODES.PAYMENT_MISMATCH }, $unset: { openOrderKey: 1 } }
  );
  throw ApiError.badRequest(
    'Payment details do not match this order. If money was debited, our team will refund it.',
    ERROR_CODES.PAYMENT_MISMATCH
  );
};

// Atomic and idempotent: whichever of checkout, webhook or reconciler gets here first wins; the rest read the result.
const settleCaptured = async (payment, gatewayPayment, source) => {
  if (!matchesOrder(payment, gatewayPayment)) await flagMismatch(payment, gatewayPayment);

  const paidAt = new Date();
  const accessDays = Number(payment.packageSnapshot?.accessDays) || 0;
  const accessExpiresAt = accessDays > 0 ? new Date(paidAt.getTime() + accessDays * MS_PER_DAY) : null;

  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $nin: SETTLED_PAYMENT_STATUSES } },
    {
      $set: {
        status: PAYMENT_STATUS.PAID,
        paymentId: gatewayPayment.id,
        method: gatewayPayment.method || null,
        paidAt,
        accessExpiresAt,
        verifiedVia: source,
        failureReason: null,
        processingSince: null,
      },
      $unset: { openOrderKey: 1 },
    },
    { new: true }
  );

  if (updated) {
    log('info', 'Payment captured', { orderId: payment.orderId, paymentId: gatewayPayment.id, source });
    notifyPurchases(updated.user); // charts and confirmation email; not awaited
  }
  return updated || reload(payment);
};

const markProcessing = async (payment, paymentId) => {
  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $in: [PAYMENT_STATUS.CREATED, PAYMENT_STATUS.EXPIRED] } },
    { $set: { status: PAYMENT_STATUS.PROCESSING, paymentId, processingSince: new Date() } },
    { new: true }
  );
  if (updated) log('warn', 'Payment awaiting confirmation', { orderId: payment.orderId, paymentId });
  return updated || reload(payment);
};

// Emails the student about a failed payment: once per order, however many cards they try, and only for a
// failure Razorpay itself reports. Not awaited by callers, never throws.
const noticeFailure = async (payment, gatewayPayment) => {
  try {
    const claimed = await Payment.updateOne(
      { _id: payment._id, status: PAYMENT_STATUS.CREATED, failureNotice: null },
      {
        $set: {
          failureNotice: {
            paymentId: gatewayPayment.id,
            method: gatewayPayment.method || null,
            reason: clip(gatewayPayment.error_description),
            at: gatewayPayment.created_at ? new Date(gatewayPayment.created_at * MS_PER_SECOND) : new Date(),
          },
        },
      }
    );
    if (!claimed.modifiedCount) return;
    const delivered = await notifyPaymentFailed(payment.user, payment.orderId);
    if (!delivered) await Payment.updateOne({ _id: payment._id }, { $unset: { failureNotice: 1 } }); // the next check tries again
  } catch (error) {
    log('error', 'Failed payment notice was not sent', { orderId: payment.orderId, error: error.message });
  }
};

const recordFailedAttempt = async (payment, gatewayPayment) => {
  const update = {
    $set: {
      lastAttempt: {
        outcome: ATTEMPT_OUTCOME.FAILED,
        code: clip(gatewayPayment.error_code),
        reason: clip(gatewayPayment.error_description),
        at: new Date(),
      },
    },
  };
  // A payment we were waiting on turned out to fail: reopen the order so the user can retry on it.
  if (payment.status === PAYMENT_STATUS.PROCESSING && payment.paymentId === gatewayPayment.id) {
    update.$set.status = PAYMENT_STATUS.CREATED;
    update.$set.processingSince = null;
    update.$set.paymentId = null;
  }
  await Payment.updateOne({ _id: payment._id, status: { $in: OPEN_PAYMENT_STATUSES } }, update);
  noticeFailure(payment, gatewayPayment);
  return reload(payment);
};

const isProcessingStale = (payment) =>
  !payment.processingSince ||
  Date.now() - payment.processingSince.getTime() > env.payment.orderTtlMinutes * MS_PER_MINUTE;

const reopenStaleProcessing = async (payment) => {
  log('warn', 'Reopening order stuck in processing with no successful payment', { orderId: payment.orderId });
  await Payment.updateOne(
    { _id: payment._id, status: PAYMENT_STATUS.PROCESSING },
    { $set: { status: PAYMENT_STATUS.CREATED, processingSince: null, paymentId: null } }
  );
  return reload(payment);
};

const expireOrder = async (payment, reason = ERROR_CODES.ORDER_EXPIRED) => {
  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: PAYMENT_STATUS.CREATED },
    { $set: { status: PAYMENT_STATUS.EXPIRED, failureReason: reason }, $unset: { openOrderKey: 1 } },
    { new: true }
  );
  return updated || reload(payment);
};

const captureAuthorized = async (payment, gatewayPayment, source) => {
  try {
    const captured = await gateway.capturePayment({
      paymentId: gatewayPayment.id,
      amount: expectedSubunits(payment),
      currency: payment.currency,
    });
    return settleCaptured(payment, captured, source);
  } catch (error) {
    if (error.code === ERROR_CODES.PAYMENT_MISMATCH) throw error;
    // Capture can race with Razorpay's auto-capture; the payment may already be captured.
    const latest = await gateway.fetchPayment(gatewayPayment.id).catch(() => null);
    if (latest?.status === GATEWAY_PAYMENT_STATUS.CAPTURED) return settleCaptured(payment, latest, source);
    log('warn', 'Capture of authorized payment did not complete', { orderId: payment.orderId, paymentId: gatewayPayment.id });
    return markProcessing(payment, gatewayPayment.id);
  }
};

const applyGatewayPayment = async (payment, gatewayPayment, source) => {
  if (gatewayPayment.order_id !== payment.orderId) await flagMismatch(payment, gatewayPayment);

  switch (gatewayPayment.status) {
    case GATEWAY_PAYMENT_STATUS.CAPTURED:
      return settleCaptured(payment, gatewayPayment, source);
    case GATEWAY_PAYMENT_STATUS.AUTHORIZED:
      if (!matchesOrder(payment, gatewayPayment)) await flagMismatch(payment, gatewayPayment);
      return env.payment.captureAuthorized
        ? captureAuthorized(payment, gatewayPayment, source)
        : markProcessing(payment, gatewayPayment.id);
    case GATEWAY_PAYMENT_STATUS.FAILED:
      return recordFailedAttempt(payment, gatewayPayment);
    default:
      return payment;
  }
};

/* ---------------------------------------------------------- reconciliation */

const RECONCILABLE_STATUSES = [...OPEN_PAYMENT_STATUSES, PAYMENT_STATUS.EXPIRED];

// Asks Razorpay what really happened to an order. Throws transient errors so callers can decide how to degrade.
const reconcileWithGateway = async (payment, { force = false } = {}) => {
  if (!RECONCILABLE_STATUSES.includes(payment.status)) return payment;

  const throttleMs = env.payment.reconcileThrottleSeconds * MS_PER_SECOND;
  if (!force && payment.lastReconciledAt && Date.now() - payment.lastReconciledAt.getTime() < throttleMs) {
    return payment;
  }

  const items = await gateway.fetchOrderPayments(payment.orderId);
  await Payment.updateOne({ _id: payment._id }, { $set: { lastReconciledAt: new Date() } });

  const captured = items.find((item) => item.status === GATEWAY_PAYMENT_STATUS.CAPTURED);
  if (captured) return settleCaptured(payment, captured, VERIFIED_VIA.RECONCILE);

  const authorized = items.find((item) => item.status === GATEWAY_PAYMENT_STATUS.AUTHORIZED);
  if (authorized) return applyGatewayPayment(payment, authorized, VERIFIED_VIA.RECONCILE);

  if (payment.status === PAYMENT_STATUS.PROCESSING) {
    const tracked = items.find((item) => item.id === payment.paymentId);
    if (tracked?.status === GATEWAY_PAYMENT_STATUS.FAILED) return recordFailedAttempt(payment, tracked);
    // Nothing captured or authorized long after we started waiting: reopen so the user is not blocked forever.
    if (isProcessingStale(payment)) return reopenStaleProcessing(payment);
  }

  const [lastFailed] = items
    .filter((item) => item.status === GATEWAY_PAYMENT_STATUS.FAILED)
    .sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
  if (lastFailed) noticeFailure(payment, lastFailed);

  return reload(payment);
};

const isGatewayDownError = (error) => error.isTransient || error.code === ERROR_CODES.PAYMENT_NOT_CONFIGURED;

const reconcileQuietly = async (payment, options) => {
  try {
    return await reconcileWithGateway(payment, options);
  } catch (error) {
    if (isGatewayDownError(error)) return reload(payment);
    throw error;
  }
};

// Only expires an order after Razorpay has confirmed it holds no successful payment.
const expireIfUnpaid = async (payment, reason) => {
  const confirmed = await reconcileWithGateway(payment, { force: true });
  return confirmed.status === PAYMENT_STATUS.CREATED ? expireOrder(confirmed, reason) : confirmed;
};

/* ---------------------------------------------------------------- checkout */

// Is this open order for exactly what the student is buying now?
const isSameOrder = (payment, item) =>
  expectedSubunits(payment) === item.amountSubunits &&
  payment.currency === env.payment.currency &&
  (payment.coupon?.code || null) === (item.coupon?.code || null) &&
  payment.packageSnapshot?.chartCount === item.snapshot.chartCount &&
  payment.packageSnapshot?.accessDays === item.snapshot.accessDays &&
  !payment.packageSnapshot?.dept; // else opened before packs were sold by count

// Returns a reusable open order, or null after safely closing a stale one.
const resolveExistingOpenOrder = async (existing, item) => {
  const current = await reconcileQuietly(existing, { force: existing.status === PAYMENT_STATUS.PROCESSING });

  if (current.status === PAYMENT_STATUS.PAID) throw alreadyPurchasedError();
  if (current.status === PAYMENT_STATUS.PROCESSING) throw paymentInProgressError();
  if (current.status !== PAYMENT_STATUS.CREATED) return null;

  const unchanged = isSameOrder(current, item);
  if (!isExpired(current) && unchanged) return current;

  // Before abandoning the old order, confirm with the gateway that it was never paid (throws if unreachable).
  const closed = await expireIfUnpaid(current, unchanged ? ERROR_CODES.ORDER_EXPIRED : 'ORDER_CHANGED');
  if (closed.status === PAYMENT_STATUS.PAID) throw alreadyPurchasedError();
  if (closed.status === PAYMENT_STATUS.PROCESSING) throw paymentInProgressError();
  return null;
};

// The student's other unpaid orders with this coupon: closed, so a limited coupon is used once.
const closeOtherCouponOrders = async (coupon, userId, openOrderKey) => {
  const others = await Payment.find({ user: userId, 'coupon.id': coupon._id, status: PAYMENT_STATUS.CREATED, openOrderKey: { $ne: openOrderKey } });
  for (const other of others) await expireIfUnpaid(other, 'COUPON_MOVED');
  if (others.length) await assertWithinLimits(coupon, userId); // one of them may turn out to be paid
};

const createGatewayOrder = async ({ user, item, openOrderKey }) => {
  const { amountSubunits, coupon } = item;
  const currency = env.payment.currency;
  const receipt = buildReceipt();

  const order = await gateway.createOrder({
    amount: amountSubunits,
    currency,
    receipt,
    notes: {
      userId: user._id.toString(),
      item: item.key,
      charts: String(item.snapshot.chartCount),
      ...(coupon ? { coupon: coupon.code } : {}),
      purpose: item.purpose,
    },
  });

  const orderIsValid =
    typeof order?.id === 'string' &&
    GATEWAY_ID_PATTERNS.ORDER.test(order.id) &&
    Number(order.amount) === amountSubunits &&
    String(order.currency).toUpperCase() === currency;

  if (!orderIsValid) {
    log('error', 'Gateway returned an unexpected order', { orderId: order?.id, amount: order?.amount });
    throw ApiError.badGateway('The payment service returned an invalid order. Please try again.');
  }

  let payment;
  try {
    payment = await Payment.create({
      user: user._id,
      package: item.packageId,
      packageSnapshot: item.snapshot,
      ...(coupon ? { coupon: { id: coupon._id, code: coupon.code, price: item.price, discount: item.discount } } : {}),
      orderId: order.id,
      amount: fromSubunits(amountSubunits),
      amountSubunits,
      currency,
      status: PAYMENT_STATUS.CREATED,
      purpose: item.purpose,
      receipt,
      openOrderKey,
      expiresAt: new Date(Date.now() + env.payment.orderTtlMinutes * MS_PER_MINUTE),
    });
  } catch (error) {
    // A concurrent request (double click, second tab) created the open order first: hand back that one.
    if (isDuplicateKeyError(error, 'openOrderKey')) {
      const winner = await Payment.findOne({ openOrderKey });
      if (winner && isSameOrder(winner, item)) return winner;
      if (winner) throw paymentInProgressError();
    }
    throw error;
  }

  // Checked again now that this order is counted: two students taking the last use at the same moment.
  if (coupon) {
    try {
      await assertWithinLimits(coupon, user._id, { exceptPaymentId: payment._id, countOwnOpen: true });
    } catch (error) {
      await expireOrder(payment, ERROR_CODES.COUPON_INVALID);
      throw error;
    }
  }
  return payment;
};

// Identical requests from one user on this instance share one in-flight call. Across instances,
// the unique openOrderKey index remains the guarantee; this only avoids creating unused gateway orders.
const inFlightCheckouts = new Map();

const createCheckoutOrder = (request) => {
  const { user, packageId, couponCode } = request;
  const key = [user._id, packageId, couponCode || ''].join(':');
  if (!inFlightCheckouts.has(key)) {
    inFlightCheckouts.set(key, prepareCheckoutOrder(request).finally(() => inFlightCheckouts.delete(key)));
  }
  return inFlightCheckouts.get(key);
};

const prepareCheckoutOrder = async (request) => {
  gateway.assertConfigured();

  const { user } = request;
  const item = await priceItem(request);
  const openOrderKey = buildOpenOrderKey(user._id, item.key);
  const existing = await Payment.findOne({ openOrderKey });
  if (existing) {
    const reusable = await resolveExistingOpenOrder(existing, item);
    if (reusable) return toCheckoutDTO(reusable, user);
  }
  if (item.coupon) await closeOtherCouponOrders(item.coupon, user._id, openOrderKey);

  const payment = await createGatewayOrder({ user, item, openOrderKey });
  return toCheckoutDTO(payment, user);
};

const verifyCheckoutPayment = async ({ user, orderId, paymentId, signature }) => {
  gateway.assertConfigured();

  const payment = await findOwnedPayment(user._id, orderId);
  if (SETTLED_PAYMENT_STATUSES.includes(payment.status)) return toPaymentDTO(payment);

  if (!gateway.isValidCheckoutSignature({ orderId, paymentId, signature })) {
    log('warn', 'SECURITY: invalid checkout signature', { orderId, paymentId, userId: user._id.toString() });
    await Payment.updateOne(
      { _id: payment._id },
      { $inc: { invalidSignatureCount: 1 }, $set: { lastAttempt: { outcome: ATTEMPT_OUTCOME.INVALID_SIGNATURE, at: new Date() } } }
    );
    throw ApiError.badRequest(
      'We could not verify this payment. If money was debited, it will be confirmed automatically or refunded.',
      ERROR_CODES.INVALID_SIGNATURE
    );
  }

  await Payment.updateOne({ _id: payment._id }, { $set: { signature } });

  // The signature proves the browser response is authentic; we still confirm amount and status with Razorpay itself.
  let gatewayPayment;
  try {
    gatewayPayment = await gateway.fetchPayment(paymentId);
  } catch (error) {
    if (!error.isTransient) throw error;
    return toPaymentDTO(await markProcessing(payment, paymentId));
  }

  const updated = await applyGatewayPayment(payment, gatewayPayment, VERIFIED_VIA.CHECKOUT);
  if (gatewayPayment.status === GATEWAY_PAYMENT_STATUS.FAILED) {
    throw ApiError.badRequest(
      clip(gatewayPayment.error_description) || 'The payment was not successful. Please try again.',
      ERROR_CODES.PAYMENT_FAILED
    );
  }
  // Signed by Razorpay but not settled yet (bank still processing): track it until it is.
  if (updated.status === PAYMENT_STATUS.CREATED) return toPaymentDTO(await markProcessing(updated, paymentId));
  return toPaymentDTO(updated);
};

const getOrderStatus = async ({ user, orderId }) => {
  let payment = await findOwnedPayment(user._id, orderId);
  if (!OPEN_PAYMENT_STATUSES.includes(payment.status)) return toPaymentDTO(payment);

  try {
    payment =
      payment.status === PAYMENT_STATUS.CREATED && isExpired(payment)
        ? await expireIfUnpaid(payment)
        : await reconcileWithGateway(payment);
  } catch (error) {
    if (!isGatewayDownError(error)) throw error;
    payment = await reload(payment);
  }
  return toPaymentDTO(payment);
};

// Informational only: a client report can never mark an order paid or failed.
const recordCheckoutAttempt = async ({ user, orderId, outcome, code, reason }) => {
  const payment = await findOwnedPayment(user._id, orderId);

  if (payment.status === PAYMENT_STATUS.CREATED) {
    await Payment.updateOne(
      { _id: payment._id, status: PAYMENT_STATUS.CREATED },
      { $inc: { attempts: 1 }, $set: { lastAttempt: { outcome, code: clip(code), reason: clip(reason), at: new Date() } } }
    );
  }

  // A closed checkout can still hide a completed payment (e.g. UPI approved after the window was closed).
  const latest = await reconcileQuietly(await reload(payment));
  return toPaymentDTO(latest);
};

const listPurchases = async ({ user }) => {
  const payments = await Payment.find({ user: user._id, status: PAYMENT_STATUS.PAID })
    .sort({ paidAt: -1 })
    .lean();
  const now = Date.now();
  return payments.map((payment) => toPurchaseDTO(payment, now));
};

/* ----------------------------------------------------------------- webhooks */

const applyRefund = async (payment, gatewayPayment) => {
  const fullyRefunded = Number(gatewayPayment?.amount_refunded) >= expectedSubunits(payment);
  if (!fullyRefunded) {
    log('info', 'Partial refund recorded by gateway', { orderId: payment.orderId, refunded: gatewayPayment?.amount_refunded });
    return;
  }
  await Payment.updateOne(
    { _id: payment._id, status: PAYMENT_STATUS.PAID },
    { $set: { status: PAYMENT_STATUS.REFUNDED, refundedAt: new Date() } }
  );
  notifyPurchases(payment.user); // closes the charts
  log('info', 'Payment refunded', { orderId: payment.orderId });
};

const applyWebhookEvent = async (event, payment, payload) => {
  const gatewayPayment = payload?.payment?.entity;
  switch (event) {
    case WEBHOOK_EVENTS.PAYMENT_AUTHORIZED:
    case WEBHOOK_EVENTS.PAYMENT_CAPTURED:
    case WEBHOOK_EVENTS.PAYMENT_FAILED:
    case WEBHOOK_EVENTS.ORDER_PAID:
      if (gatewayPayment) await applyGatewayPayment(payment, gatewayPayment, VERIFIED_VIA.WEBHOOK);
      return;
    case WEBHOOK_EVENTS.REFUND_PROCESSED:
      await applyRefund(payment, gatewayPayment);
      return;
    default:
  }
};

const handleWebhook = async ({ rawBody, signature, eventId }) => {
  if (!gateway.isWebhookConfigured()) {
    throw ApiError.serviceUnavailable('Webhooks are not configured.', ERROR_CODES.PAYMENT_NOT_CONFIGURED);
  }
  if (!gateway.isValidWebhookSignature(rawBody, signature)) {
    log('warn', 'SECURITY: rejected webhook with invalid signature', { eventId });
    throw ApiError.badRequest('Invalid webhook signature.', ERROR_CODES.INVALID_SIGNATURE);
  }

  let body;
  try {
    body = JSON.parse(rawBody.toString('utf8'));
  } catch {
    throw ApiError.badRequest('Webhook body is not valid JSON.');
  }

  const id = clip(eventId) || sha256Hex(rawBody);
  if (await WebhookEvent.exists({ eventId: id })) return { duplicate: true };

  const event = String(body.event || '');
  const orderId = body.payload?.payment?.entity?.order_id || body.payload?.order?.entity?.id || null;
  const payment = orderId ? await Payment.findOne({ orderId }) : null;

  if (payment) {
    try {
      await applyWebhookEvent(event, payment, body.payload);
    } catch (error) {
      // A mismatch is already flagged and logged; retrying the webhook would not change the outcome.
      if (error.code !== ERROR_CODES.PAYMENT_MISMATCH) throw error;
    }
  }

  // Recorded only after successful processing, so a failed attempt is retried by Razorpay.
  await WebhookEvent.create({ eventId: id, event, orderId }).catch((error) => {
    if (!isDuplicateKeyError(error, 'eventId')) throw error;
  });
  return { processed: Boolean(payment) };
};

/* ------------------------------------------------------------ background job */

const reconcileStalePayments = async () => {
  if (!gateway.isConfigured()) return { checked: 0 };

  const candidates = await Payment.find({
    $or: [
      { status: PAYMENT_STATUS.PROCESSING },
      { status: PAYMENT_STATUS.CREATED, expiresAt: { $ne: null, $lte: new Date() } },
    ],
  })
    .sort({ updatedAt: 1 })
    .limit(env.payment.reconcileBatchSize);

  let checked = 0;
  for (const candidate of candidates) {
    try {
      if (candidate.status === PAYMENT_STATUS.CREATED) {
        await expireIfUnpaid(candidate);
      } else {
        await reconcileWithGateway(candidate, { force: true });
      }
      checked += 1;
    } catch (error) {
      if (error.isTransient) break;
      log('error', 'Reconciliation failed for order', { orderId: candidate.orderId, error: error.message });
    }
  }
  return { checked };
};

const ensureIndexes = () => Promise.all([Payment.init(), WebhookEvent.init()]);

module.exports = {
  getQuote,
  createCheckoutOrder,
  verifyCheckoutPayment,
  getOrderStatus,
  recordCheckoutAttempt,
  listPurchases,
  handleWebhook,
  reconcileStalePayments,
  hasAnyActivePurchase,
  ensureIndexes,
};
