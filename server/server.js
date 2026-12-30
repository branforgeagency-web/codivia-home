const mongoose = require('mongoose');
const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const paymentService = require('./services/paymentService');
const razorpayGateway = require('./services/razorpayGateway');
const { startPaymentReconciler } = require('./jobs/paymentReconciler');

const SHUTDOWN_GRACE_MS = 10000;
// Longer than the AWS load balancer's idle timeout (240 s); otherwise it reuses connections Node has
// just closed and users get random 502 errors.
const KEEP_ALIVE_MS = 250 * 1000;

const ensurePaymentIndexes = () =>
  paymentService
    .ensureIndexes()
    .then(() => console.log('[Payments] Indexes ready.'))
    .catch((error) =>
      // The unique indexes are what prevent duplicate open orders and double crediting: surface failures loudly.
      console.error('[Payments] CRITICAL: could not build payment indexes:', error.message)
    );

const registerShutdown = (server, stopReconciler) => {
  let shuttingDown = false;

  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[Server] ${signal} received: finishing in-flight requests before exit.`);
    stopReconciler();

    const forceExit = setTimeout(() => {
      console.error('[Server] Forced exit after shutdown grace period.');
      process.exit(1);
    }, SHUTDOWN_GRACE_MS);
    forceExit.unref();

    server.close(async () => {
      await mongoose.connection.close(false).catch(() => {});
      process.exit(0);
    });
  };

  ['SIGTERM', 'SIGINT'].forEach((signal) => process.on(signal, () => shutdown(signal)));
};

process.on('unhandledRejection', (reason) => console.error('[Server] Unhandled promise rejection:', reason));

const startServer = async () => {
  razorpayGateway.checkConfiguration();
  await connectDB();
  ensurePaymentIndexes();

  const server = app.listen(env.port, () => {
    console.log(`Codivia API running on port ${env.port} (${env.nodeEnv})`);
    console.log(`Health check: http://localhost:${env.port}${env.apiPrefix}/health`);
  });

  server.keepAliveTimeout = KEEP_ALIVE_MS;

  registerShutdown(server, startPaymentReconciler());
};

startServer();

module.exports = app;
