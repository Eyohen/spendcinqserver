// controller/generalLedgerController.js
const db = require('../models');
const { GeneralLedger, Company } = db;
const { DEFAULT_TEMPLATE_ID } = require('../seeders/defaultGeneralLedger');

// Get general ledger accounts for a company
const getGeneralLedger = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { accountType, isActive } = req.query;

    const where = { companyId };

    if (accountType) {
      where.accountType = accountType;
    }

    if (isActive !== undefined) {
      where.isActive = isActive === 'true';
    }

    const ledgerAccounts = await GeneralLedger.findAll({
      where,
      order: [['accountCode', 'ASC']]
    });

    res.json({ success: true, accounts: ledgerAccounts });
  } catch (error) {
    console.error('Get general ledger error:', error);
    res.status(500).json({ success: false, message: 'Failed to get general ledger', error: error.message });
  }
};

// Get default general ledger template
const getDefaultTemplate = async (req, res) => {
  try {
    const defaultLedger = await GeneralLedger.findAll({
      where: { isDefault: true, companyId: DEFAULT_TEMPLATE_ID },
      order: [['accountCode', 'ASC']]
    });

    res.json({ success: true, template: defaultLedger });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get default template', error: error.message });
  }
};

// Create general ledger account
const createAccount = async (req, res) => {
  try {
    const { companyId } = req.params;
    const {
      accountCode,
      accountName,
      accountType,
      accountCategory,
      parentAccountCode,
      description
    } = req.body;

    // Check if account code already exists for this company
    const existing = await GeneralLedger.findOne({
      where: { companyId, accountCode }
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'Account code already exists' });
    }

    const account = await GeneralLedger.create({
      companyId,
      accountCode,
      accountName,
      accountType,
      accountCategory,
      parentAccountCode,
      description,
      balance: 0,
      isDefault: false,
      isActive: true
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      account
    });
  } catch (error) {
    console.error('Create account error:', error);
    res.status(500).json({ success: false, message: 'Failed to create account', error: error.message });
  }
};

// Update general ledger account
const updateAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const account = await GeneralLedger.findByPk(id);
    if (!account) {
      return res.status(404).json({ success: false, message: 'Account not found' });
    }

    // Don't allow changing account code
    delete updateData.accountCode;
    delete updateData.companyId;

    await account.update(updateData);

    res.json({
      success: true,
      message: 'Account updated successfully',
      account
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update account', error: error.message });
  }
};

// Delete (deactivate) general ledger account
const deleteAccount = async (req, res) => {
  try {
    const { id } = req.params;

    const account = await GeneralLedger.findByPk(id);
    if (!account) {
      return res.status(404).json({ success: false, message: 'Account not found' });
    }

    await account.update({ isActive: false });

    res.json({ success: true, message: 'Account deactivated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete account', error: error.message });
  }
};

// Upload custom general ledger (bulk create from CSV/Excel data)
const uploadCustomLedger = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { ledgerData } = req.body;

    if (!Array.isArray(ledgerData) || ledgerData.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid ledger data' });
    }

    // Clear existing ledger for this company
    await GeneralLedger.destroy({ where: { companyId } });

    // Create new ledger entries
    const accounts = ledgerData.map(ledger => ({
      companyId,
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

    await GeneralLedger.bulkCreate(accounts);

    // Update company
    await Company.update(
      { generalLedgerSetup: 'custom' },
      { where: { id: companyId } }
    );

    res.json({
      success: true,
      message: 'Custom general ledger uploaded successfully',
      accountCount: accounts.length
    });
  } catch (error) {
    console.error('Upload custom ledger error:', error);
    res.status(500).json({ success: false, message: 'Failed to upload custom ledger', error: error.message });
  }
};

module.exports = {
  getGeneralLedger,
  getDefaultTemplate,
  createAccount,
  updateAccount,
  deleteAccount,
  uploadCustomLedger
};
