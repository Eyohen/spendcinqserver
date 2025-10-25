// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controller/authController');
const { verifyToken } = require('../middleware/auth');

// Admin routes
router.post('/admin/login', authController.adminLogin);
router.get('/admin/profile', verifyToken, authController.getAdminProfile);

// Employee routes
router.post('/employee/login', authController.employeeLogin);
router.get('/employee/profile', verifyToken, authController.getEmployeeProfile);

// Logout
router.post('/logout', verifyToken, authController.logout);

module.exports = router;
