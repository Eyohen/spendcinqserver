// routes/employeeRoutes.js
const express = require('express');
const router = express.Router();
const employeeController = require('../controller/employeeController');
const { verifyToken } = require('../middleware/auth');

// All routes require authentication
router.use(verifyToken);

// Department routes
router.get('/departments/company/:companyId', employeeController.getDepartments);
router.post('/departments', employeeController.createDepartment);

// Employee CRUD
router.get('/company/:companyId', employeeController.getEmployees);
router.get('/:id', employeeController.getEmployee);
router.post('/', employeeController.createEmployee);
router.put('/:id', employeeController.updateEmployee);
router.delete('/:id', employeeController.deleteEmployee);
router.patch('/:id/activate', employeeController.activateEmployee);

module.exports = router;
