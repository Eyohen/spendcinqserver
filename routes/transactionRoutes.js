// routes/transactionRoutes.js
const express = require('express');
const router = express.Router();
const transactionController = require('../controller/transactionController');
const { verifyToken } = require('../middleware/auth');

// All routes require authentication
router.use(verifyToken);

// Transaction CRUD
router.get('/company/:companyId', transactionController.getTransactions);
router.get('/:id', transactionController.getTransaction);
router.post('/', transactionController.createTransaction);
router.put('/:id', transactionController.updateTransaction);

// Approval actions
router.patch('/:id/approve', transactionController.approveTransaction);
router.patch('/:id/reject', transactionController.rejectTransaction);
router.patch('/bulk/approve', transactionController.bulkApprove);
router.patch('/:id/reconcile', transactionController.reconcileTransaction);

module.exports = router;
