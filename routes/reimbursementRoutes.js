// routes/reimbursementRoutes.js
const express = require('express');
const router = express.Router();
const reimbursementController = require('../controller/reimbursementController');
const { verifyToken } = require('../middleware/auth');

// All routes require authentication
router.use(verifyToken);

// Reimbursement operations
router.get('/company/:companyId', reimbursementController.getReimbursements);
router.get('/:id', reimbursementController.getReimbursement);
router.patch('/:id/process', reimbursementController.processReimbursement);
router.patch('/:id/complete', reimbursementController.completeReimbursement);
router.get('/employee/:employeeId/summary', reimbursementController.getEmployeeReimbursementSummary);

module.exports = router;
