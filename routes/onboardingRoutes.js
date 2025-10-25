// routes/onboardingRoutes.js
const express = require('express');
const router = express.Router();
const onboardingController = require('../controller/onboardingController');
const { verifyToken } = require('../middleware/auth');

// Registration and onboarding
router.post('/register', onboardingController.registerCompany);
router.post('/general-ledger', verifyToken, onboardingController.setupGeneralLedger);
router.post('/plan', verifyToken, onboardingController.selectPlan);
router.get('/status/:companyId', verifyToken, onboardingController.getOnboardingStatus);

module.exports = router;
