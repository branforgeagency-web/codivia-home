const mongoose = require('mongoose');
const env = require('../config/env');
const paymentService = require('../services/paymentService');

const MS_PER_MINUTE = 60 * 1000;
const CONNECTED = 1;

// Safety net for payments whose confirmation never reached us (browser closed, network drop,
// server restart, missed webhook). Every step is idempotent, so overlapping runs or instances are safe.
const startPaymentReconciler = () => {
  const intervalMinutes = env.payment.reconcileIntervalMinutes;
  if (!intervalMinutes) {
    console.log('[Payments] Background reconciliation disabled (PAYMENT_RECONCILE_INTERVAL_MINUTES=0).');
    return () => {};
  }

  let running = false;
  const tick = async () => {
    if (running || mongoose.connection.readyState !== CONNECTED) return;
    running = true;
    try {
      const { checked } = await paymentService.reconcileStalePayments();
      if (checked) console.log(`[Payments] Reconciled ${checked} pending order(s).`);
    } catch (error) {
      console.error('[Payments] Reconciliation run failed:', error.message);
    } finally {
      running = false;
    }
  };

  const timer = setInterval(tick, intervalMinutes * MS_PER_MINUTE);
  timer.unref();
  return () => clearInterval(timer);
};

module.exports = { startPaymentReconciler };
