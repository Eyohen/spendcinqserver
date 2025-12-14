// controller/generalLedgerController.js
const db = require('../models');
const { GeneralLedger, Company, GLTransaction, Transaction } = db;
const { DEFAULT_TEMPLATE_ID } = require('../seeders/defaultGeneralLedger');
const XLSX = require('xlsx');
const { Op } = require('sequelize');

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

// Upload custom general ledger from file (CSV/Excel)
const uploadLedgerFile = async (req, res) => {
  try {
    const { companyId } = req.params;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    console.log('File received:', req.file.originalname, 'Size:', req.file.size);

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

    console.log('Raw data parsed:', rawData.length, 'rows');
    console.log('First row sample:', rawData[0]);

    if (!rawData || rawData.length === 0) {
      return res.status(400).json({ success: false, message: 'File is empty or invalid format' });
    }

    // Validate and transform data
    const ledgerData = rawData
      .filter((row, index) => {
        // Skip completely empty rows
        const hasData = Object.values(row).some(val => val && String(val).trim());
        if (!hasData) {
          console.log(`Skipping empty row ${index + 2}`);
          return false;
        }
        return true;
      })
      .map((row, index) => {
        console.log(`Processing row ${index + 2}:`, row);

        // Support flexible column names (case-insensitive and with variations)
        const getFieldValue = (row, ...possibleNames) => {
          for (const name of possibleNames) {
            if (row[name] !== undefined && row[name] !== null && row[name] !== '') {
              return row[name];
            }
          }
          return null;
        };

        const accountCode = getFieldValue(
          row,
          '*Code', 'Code', '*code', 'code',
          'accountCode', 'AccountCode', 'account_code', 'Account Code',
          'ACCOUNT CODE', 'Account code'
        );

        const accountName = getFieldValue(
          row,
          '*Name', 'Name', '*name', 'name',
          'accountName', 'AccountName', 'account_name', 'Account Name',
          'ACCOUNT NAME', 'Account name'
        );

        const accountType = getFieldValue(
          row,
          '*Type', 'Type', '*type', 'type',
          'accountType', 'AccountType', 'account_type', 'Account Type',
          'ACCOUNT TYPE', 'Account type'
        );

        const accountCategory = getFieldValue(
          row,
          'accountCategory', 'AccountCategory', 'account_category', 'Account Category',
          'category', 'Category', 'ACCOUNT CATEGORY'
        );

        const balance = getFieldValue(
          row,
          'balance', 'Balance', 'BALANCE', 'Amount', 'amount'
        );

        const description = getFieldValue(
          row,
          'description', 'Description', 'DESCRIPTION', 'desc', 'Desc'
        );

        const parentAccountCode = getFieldValue(
          row,
          'parentAccountCode', 'ParentAccountCode', 'parent_account_code',
          'Parent Account Code', 'Parent Code', 'PARENT ACCOUNT CODE'
        );

        if (!accountCode || !accountName || !accountType) {
          console.error(`Row ${index + 2} validation failed:`, {
            accountCode,
            accountName,
            accountType,
            allKeys: Object.keys(row)
          });
          throw new Error(`Row ${index + 2}: Missing required fields (accountCode, accountName, accountType)`);
        }

        // Allow ANY account type (no validation) since each company has unique GL structure
        const normalizedType = String(accountType).trim();

        // Extract all other fields as metadata (everything except the core fields)
        const coreFields = ['*Code', 'Code', '*code', 'code', 'accountCode', 'AccountCode', 'account_code', 'Account Code',
                           '*Name', 'Name', '*name', 'name', 'accountName', 'AccountName', 'account_name', 'Account Name',
                           '*Type', 'Type', '*type', 'type', 'accountType', 'AccountType', 'account_type', 'Account Type',
                           'accountCategory', 'AccountCategory', 'account_category', 'Account Category', 'category', 'Category',
                           'parentAccountCode', 'ParentAccountCode', 'parent_account_code', 'Parent Account Code',
                           'description', 'Description', 'DESCRIPTION', 'desc', 'Desc',
                           'balance', 'Balance', 'BALANCE', 'Amount', 'amount'];

        // Store all non-core fields in metadata
        const metadata = {};
        Object.keys(row).forEach(key => {
          if (!coreFields.includes(key) && row[key] !== null && row[key] !== undefined && row[key] !== '') {
            metadata[key] = row[key];
          }
        });

        console.log(`Row ${index + 2} metadata:`, metadata);

        return {
          accountCode: String(accountCode).trim(),
          accountName: String(accountName).trim(),
          accountType: normalizedType, // Accept ANY type
          accountCategory: accountCategory ? String(accountCategory).trim() : null,
          parentAccountCode: parentAccountCode ? String(parentAccountCode).trim() : null,
          description: description ? String(description).trim() : null,
          balance: parseFloat(balance) || 0,
          metadata: metadata // Store all extra fields here
        };
      });

    // Clear existing ledger for this company
    await GeneralLedger.destroy({ where: { companyId } });

    // Create new ledger entries
    const accounts = ledgerData.map(ledger => ({
      companyId,
      accountCode: ledger.accountCode,
      accountName: ledger.accountName,
      accountType: ledger.accountType,
      accountCategory: ledger.accountCategory,
      parentAccountCode: ledger.parentAccountCode,
      description: ledger.description,
      balance: ledger.balance,
      metadata: ledger.metadata || {}, // Include all custom fields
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
      message: 'General ledger file uploaded successfully',
      accountCount: accounts.length
    });
  } catch (error) {
    console.error('Upload ledger file error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to upload general ledger file'
    });
  }
};

// Upload custom general ledger (bulk create from JSON data - kept for backward compatibility)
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

// Get GL analytics for dashboard
const getGLAnalytics = async (req, res) => {
  try {
    const { companyId } = req.params;

    // Get account balances by type
    const accountsByType = await GeneralLedger.findAll({
      where: { companyId, isActive: true },
      attributes: [
        'accountType',
        [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'accountCount'],
        [db.sequelize.fn('SUM', db.sequelize.col('balance')), 'totalBalance']
      ],
      group: ['accountType']
    });

    // Get total accounts count
    const totalAccounts = await GeneralLedger.count({
      where: { companyId, isActive: true }
    });

    // Get unmapped transactions (transactions without GL entries)
    const unmappedTransactions = await Transaction.count({
      where: {
        companyId,
        status: { [Op.in]: ['approved', 'reconciled'] }
      },
      include: [{
        model: GLTransaction,
        as: 'glTransactions',
        required: false,
        where: { id: { [Op.ne]: null } }
      }],
      having: db.sequelize.where(
        db.sequelize.fn('COUNT', db.sequelize.col('glTransactions.id')),
        0
      )
    });

    // Calculate key metrics
    const metrics = {
      totalAssets: 0,
      totalLiabilities: 0,
      totalEquity: 0,
      totalRevenue: 0,
      totalExpenses: 0
    };

    accountsByType.forEach(item => {
      const balance = parseFloat(item.dataValues.totalBalance) || 0;
      switch (item.accountType) {
        case 'Asset':
          metrics.totalAssets = balance;
          break;
        case 'Liability':
          metrics.totalLiabilities = balance;
          break;
        case 'Equity':
          metrics.totalEquity = balance;
          break;
        case 'Revenue':
          metrics.totalRevenue = balance;
          break;
        case 'Expense':
          metrics.totalExpenses = balance;
          break;
      }
    });

    res.json({
      success: true,
      analytics: {
        ...metrics,
        totalAccounts,
        unmappedTransactions,
        accountsByType: accountsByType.map(item => ({
          accountType: item.accountType,
          accountCount: parseInt(item.dataValues.accountCount),
          totalBalance: parseFloat(item.dataValues.totalBalance) || 0
        }))
      }
    });
  } catch (error) {
    console.error('Get GL analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get GL analytics',
      error: error.message
    });
  }
};

// Get GL account balances trend
const getGLBalanceTrend = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { accountType, period = '30d' } = req.query;

    // For now, return current balances grouped by category
    // In a full implementation, you'd track historical balance changes
    const where = { companyId, isActive: true };
    if (accountType) {
      where.accountType = accountType;
    }

    const balances = await GeneralLedger.findAll({
      where,
      attributes: ['accountCode', 'accountName', 'accountType', 'accountCategory', 'balance'],
      order: [['balance', 'DESC']],
      limit: 20
    });

    res.json({
      success: true,
      balances
    });
  } catch (error) {
    console.error('Get GL balance trend error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get GL balance trend',
      error: error.message
    });
  }
};

// Link transaction to GL account
const linkTransactionToGL = async (req, res) => {
  try {
    const { transactionId, glAccountId, debitCredit } = req.body;

    // Verify transaction exists
    const transaction = await Transaction.findByPk(transactionId);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    // Verify GL account exists and belongs to same company
    const glAccount = await GeneralLedger.findByPk(glAccountId);
    if (!glAccount || glAccount.companyId !== transaction.companyId) {
      return res.status(404).json({ success: false, message: 'GL account not found or does not belong to this company' });
    }

    // Check if link already exists
    const existing = await GLTransaction.findOne({
      where: { transactionId, glAccountId }
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'Transaction already linked to this GL account' });
    }

    // Create GL transaction link
    const glTransaction = await GLTransaction.create({
      companyId: transaction.companyId,
      transactionId,
      glAccountId,
      amount: transaction.amount,
      debitCredit: debitCredit || 'Debit',
      description: transaction.description,
      postingDate: transaction.transactionDate || new Date(),
      isReconciled: false
    });

    // Update GL account balance
    const balanceChange = debitCredit === 'Debit' ? transaction.amount : -transaction.amount;
    await glAccount.update({
      balance: parseFloat(glAccount.balance) + parseFloat(balanceChange)
    });

    res.json({
      success: true,
      message: 'Transaction linked to GL account successfully',
      glTransaction
    });
  } catch (error) {
    console.error('Link transaction to GL error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to link transaction to GL account',
      error: error.message
    });
  }
};

module.exports = {
  getGeneralLedger,
  getDefaultTemplate,
  createAccount,
  updateAccount,
  deleteAccount,
  uploadCustomLedger,
  uploadLedgerFile,
  getGLAnalytics,
  getGLBalanceTrend,
  linkTransactionToGL
};
