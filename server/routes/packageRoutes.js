const express = require('express');
const packageController = require('../controllers/packageController');
const validate = require('../middleware/validate');
const { listPackagesSchema, departmentParamsSchema } = require('../validators/packageValidators');

const router = express.Router();

router.get('/', validate(listPackagesSchema, 'query'), packageController.listPackages);
router.get('/departments', packageController.listDepartments);
router.get('/departments/:deptId', validate(departmentParamsSchema, 'params'), packageController.getDepartmentPackages);

module.exports = router;
