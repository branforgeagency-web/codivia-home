const express = require('express');
const { createOrder, verifyPayment, handleWebhook } = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/create-order', protect, createOrder);
router.post('/verify-signature', protect, verifyPayment);
router.post('/webhook', handleWebhook);

module.exports = router;
