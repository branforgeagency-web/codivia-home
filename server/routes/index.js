const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./authRoutes');
const paymentRoutes = require('./paymentRoutes');
const packageRoutes = require('./packageRoutes');
const departmentRoutes = require('./departmentRoutes');
const certificateRoutes = require('./certificateRoutes');
const { PAYMENT_ROUTE_PATHS } = require('../constants/paymentConstants');

const router = express.Router();

// AWS checks this address: 503 without a database, so a broken release never replaces a working one.
router.get('/health', (req, res) => {
  const connected = mongoose.connection.readyState === mongoose.ConnectionStates.connected;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'online' : 'degraded',
    platform: 'Codivia API',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

router.use('/auth', authRoutes);
router.use(PAYMENT_ROUTE_PATHS.BASE, paymentRoutes);
router.use('/packages', packageRoutes);
router.use('/departments', departmentRoutes);
router.use('/certificates', certificateRoutes);

module.exports = router;
