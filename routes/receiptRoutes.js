// routes/receiptRoutes.js
const express = require('express');
const router = express.Router();
const receiptController = require('../controller/receiptController');
const { verifyToken } = require('../middleware/auth');
const { upload } = require('../middleware/cloudinary');

// All routes require authentication
router.use(verifyToken);

// Receipt operations
router.post('/upload', upload.single('receipt'), receiptController.uploadReceipt);
router.get('/transaction/:transactionId', receiptController.getTransactionReceipts);
router.delete('/:id', receiptController.deleteReceipt);
router.post('/:id/ocr', receiptController.processOCR);

module.exports = router;
