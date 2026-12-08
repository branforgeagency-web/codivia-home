const express = require('express');
const packageController = require('../controllers/packageController');

const router = express.Router();

router.get('/public', packageController.listPublicDepartments);

module.exports = router;
