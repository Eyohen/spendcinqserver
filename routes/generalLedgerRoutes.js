// routes/generalLedgerRoutes.js
const express = require('express');
const router = express.Router();
const generalLedgerController = require('../controller/generalLedgerController');
const { verifyToken } = require('../middleware/auth');

// All routes require authentication
router.use(verifyToken);

// General Ledger operations
router.get('/company/:companyId', generalLedgerController.getGeneralLedger);
router.get('/default-template', generalLedgerController.getDefaultTemplate);
router.post('/company/:companyId', generalLedgerController.createAccount);
router.put('/:id', generalLedgerController.updateAccount);
router.delete('/:id', generalLedgerController.deleteAccount);
router.post('/company/:companyId/upload', generalLedgerController.uploadCustomLedger);

module.exports = router;
