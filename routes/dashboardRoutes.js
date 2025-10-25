// routes/dashboardRoutes.js
const express = require('express');
const router = express.Router();
const dashboardController = require('../controller/dashboardController');
const { verifyToken } = require('../middleware/auth');

// All routes require authentication
router.use(verifyToken);

// Dashboard analytics
router.get('/:companyId/analytics', dashboardController.getDashboardAnalytics);
router.get('/:companyId/trends', dashboardController.getMonthlyTrends);
router.get('/:companyId/categories', dashboardController.getCategoryBreakdown);
router.get('/:companyId/departments', dashboardController.getDepartmentBudgets);
router.get('/:companyId/recent', dashboardController.getRecentTransactions);
router.get('/:companyId/top-employees', dashboardController.getTopEmployees);

module.exports = router;
