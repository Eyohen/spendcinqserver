// controller/onboardingController.js
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../models');
const { Admin, Company, Subscription, GeneralLedger, ExpenseCategory } = db;
const { DEFAULT_TEMPLATE_ID } = require('../seeders/defaultGeneralLedger');

const generateToken = (userId, type) => {
  return jwt.sign({ id: userId, type }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// Step 1 & 2 Combined: Register Admin and Company
const registerCompany = async (req, res) => {
  try {
    const {
      // Step 1: Personal Info
      firstName,
      lastName,
      email,
      password,
      // Step 2: Company Info
      companyName,
      industry,
      companySize,
      role,
      phone,
      country
    } = req.body;

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ where: { email } });
    if (existingAdmin) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    // Create company
    const company = await Company.create({
      name: companyName,
      industry,
      companySize,
      phone,
      country,
      isActive: true,
      onboardingCompleted: false
    });

    // Create admin
    const admin = await Admin.create({
      companyId: company.id,
      firstName,
      lastName,
      email,
      password,
      role,
      phone,
      isActive: true,
      emailVerified: false,
      verificationToken: crypto.randomBytes(32).toString('hex')
    });

    // Generate token
    const token = generateToken(admin.id, 'admin');

    res.status(201).json({
      success: true,
      message: 'Company and admin registered successfully',
      user: {
        id: admin.id,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        role: admin.role,
        companyId: company.id,
        type: 'admin'
      },
      company: {
        id: company.id,
        name: company.name,
        industry: company.industry,
        companySize: company.companySize
      },
      access_token: token,
      step: 3 // Next step: General Ledger setup
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ success: false, message: 'Registration failed', error: error.message });
  }
};

// Step 3: General Ledger Setup
const setupGeneralLedger = async (req, res) => {
  try {
    const { companyId, useTemplate, ledgerData } = req.body;

    const company = await Company.findByPk(companyId);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    if (useTemplate === 'default') {
      // Copy default general ledger template
      const defaultLedgers = await GeneralLedger.findAll({
        where: { isDefault: true, companyId: DEFAULT_TEMPLATE_ID }
      });

      if (defaultLedgers.length === 0) {
        return res.status(400).json({ success: false, message: 'Default template not available' });
      }

      // Create company-specific ledger entries from default
      const companyLedgers = defaultLedgers.map(ledger => ({
        companyId: company.id,
        accountCode: ledger.accountCode,
        accountName: ledger.accountName,
        accountType: ledger.accountType,
        accountCategory: ledger.accountCategory,
        parentAccountCode: ledger.parentAccountCode,
        description: ledger.description,
        balance: 0,
        isDefault: false,
        isActive: true
      }));

      await GeneralLedger.bulkCreate(companyLedgers);

      await company.update({ generalLedgerSetup: 'default' });

      res.json({
        success: true,
        message: 'Default general ledger template applied successfully',
        ledgerCount: companyLedgers.length
      });

    } else if (useTemplate === 'custom' && ledgerData) {
      // Upload custom general ledger
      // ledgerData should be an array of ledger entries parsed from Excel/CSV
      const customLedgers = ledgerData.map(ledger => ({
        companyId: company.id,
        accountCode: ledger.accountCode,
        accountName: ledger.accountName,
        accountType: ledger.accountType,
        accountCategory: ledger.accountCategory || null,
        parentAccountCode: ledger.parentAccountCode || null,
        description: ledger.description || null,
        balance: ledger.balance || 0,
        isDefault: false,
        isActive: true
      }));

      await GeneralLedger.bulkCreate(customLedgers);

      await company.update({ generalLedgerSetup: 'custom' });

      res.json({
        success: true,
        message: 'Custom general ledger uploaded successfully',
        ledgerCount: customLedgers.length
      });

    } else if (useTemplate === 'skip') {
      // Skip general ledger setup
      await company.update({ generalLedgerSetup: 'skipped' });

      res.json({
        success: true,
        message: 'General ledger setup skipped'
      });

    } else {
      return res.status(400).json({ success: false, message: 'Invalid general ledger setup option' });
    }

  } catch (error) {
    console.error('General ledger setup error:', error);
    res.status(500).json({ success: false, message: 'General ledger setup failed', error: error.message });
  }
};

// Step 4: Subscription Plan Selection
const selectPlan = async (req, res) => {
  try {
    const { companyId, plan } = req.body;

    const company = await Company.findByPk(companyId);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    // Plan pricing (in Naira)
    const plans = {
      'Starter': { amount: 4500, employeeLimit: 10, transactionLimit: 500 },
      'Professional': { amount: 15000, employeeLimit: 50, transactionLimit: null },
      'Enterprise': { amount: 27000, employeeLimit: null, transactionLimit: null }
    };

    const selectedPlan = plans[plan];
    if (!selectedPlan) {
      return res.status(400).json({ success: false, message: 'Invalid plan selected' });
    }

    // Create subscription with 30-day trial
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 30);

    const currentPeriodStart = new Date();
    const currentPeriodEnd = new Date();
    currentPeriodEnd.setMonth(currentPeriodEnd.getMonth() + 1);

    const subscription = await Subscription.create({
      companyId: company.id,
      plan,
      amount: selectedPlan.amount,
      currency: 'NGN',
      billingCycle: 'monthly',
      status: 'trial',
      employeeLimit: selectedPlan.employeeLimit,
      transactionLimit: selectedPlan.transactionLimit,
      currentEmployees: 0,
      currentTransactions: 0,
      trialEndsAt,
      currentPeriodStart,
      currentPeriodEnd
    });

    // Mark onboarding as completed
    await company.update({ onboardingCompleted: true });

    // Create default expense categories for the company
    await createDefaultCategories(company.id);

    res.json({
      success: true,
      message: 'Subscription plan selected successfully. Onboarding completed!',
      subscription: {
        plan: subscription.plan,
        amount: subscription.amount,
        status: subscription.status,
        trialEndsAt: subscription.trialEndsAt,
        employeeLimit: subscription.employeeLimit,
        transactionLimit: subscription.transactionLimit
      },
      onboardingCompleted: true
    });

  } catch (error) {
    console.error('Plan selection error:', error);
    res.status(500).json({ success: false, message: 'Plan selection failed', error: error.message });
  }
};

// Helper function to create default expense categories
const createDefaultCategories = async (companyId) => {
  const defaultCategories = [
    { name: 'Travel & Transport', icon: 'plane', color: '#3b82f6' },
    { name: 'Office Supplies', icon: 'package', color: '#8b5cf6' },
    { name: 'Software & Tools', icon: 'laptop', color: '#06b6d4' },
    { name: 'Client Entertainment', icon: 'coffee', color: '#f59e0b' },
    { name: 'Equipment', icon: 'monitor', color: '#10b981' },
    { name: 'Marketing', icon: 'megaphone', color: '#ec4899' },
    { name: 'Utilities', icon: 'zap', color: '#fbbf24' },
    { name: 'Other', icon: 'more-horizontal', color: '#6b7280' }
  ];

  const categories = defaultCategories.map(cat => ({
    companyId,
    name: cat.name,
    icon: cat.icon,
    color: cat.color,
    isDefault: false,
    isActive: true
  }));

  await ExpenseCategory.bulkCreate(categories);
};

// Get Onboarding Status
const getOnboardingStatus = async (req, res) => {
  try {
    const { companyId } = req.params;

    const company = await Company.findByPk(companyId, {
      include: [{
        model: Subscription,
        as: 'subscription'
      }]
    });

    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    res.json({
      success: true,
      onboarding: {
        completed: company.onboardingCompleted,
        generalLedgerSetup: company.generalLedgerSetup,
        hasSubscription: !!company.subscription
      }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get onboarding status', error: error.message });
  }
};

module.exports = {
  registerCompany,
  setupGeneralLedger,
  selectPlan,
  getOnboardingStatus
};
