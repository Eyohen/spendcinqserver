// routes/generalLedgerRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const generalLedgerController = require('../controller/generalLedgerController');
const { verifyToken } = require('../middleware/auth');

// Configure multer for file upload (memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept CSV and Excel files
    const allowedTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only CSV and Excel files are allowed.'));
    }
  }
});

// All routes require authentication
router.use(verifyToken);

// General Ledger operations
router.get('/company/:companyId', generalLedgerController.getGeneralLedger);
router.get('/company/:companyId/analytics', generalLedgerController.getGLAnalytics);
router.get('/company/:companyId/balance-trend', generalLedgerController.getGLBalanceTrend);
router.get('/default-template', generalLedgerController.getDefaultTemplate);
router.post('/company/:companyId', generalLedgerController.createAccount);
router.put('/:id', generalLedgerController.updateAccount);
router.delete('/:id', generalLedgerController.deleteAccount);
router.post('/company/:companyId/upload', generalLedgerController.uploadCustomLedger);
router.post('/company/:companyId/upload-file', upload.single('file'), generalLedgerController.uploadLedgerFile);
router.post('/link-transaction', generalLedgerController.linkTransactionToGL);

module.exports = router;
