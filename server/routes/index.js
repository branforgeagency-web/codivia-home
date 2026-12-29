const express = require('express');
const authRoutes = require('./authRoutes');
const paymentRoutes = require('./paymentRoutes');
const packageRoutes = require('./packageRoutes');
const departmentRoutes = require('./departmentRoutes');
const certificateRoutes = require('./certificateRoutes');
const { PAYMENT_ROUTE_PATHS } = require('../constants/paymentConstants');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'online',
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
