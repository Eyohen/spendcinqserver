// seeders/defaultGeneralLedger.js
const db = require('../models');
const { GeneralLedger } = db;

// Special UUID for system default templates (not associated with any company)
const DEFAULT_TEMPLATE_ID = '00000000-0000-0000-0000-000000000000';

const defaultGeneralLedgerTemplate = [
  // ASSETS (1000-1999)
  { accountCode: '1000', accountName: 'Cash', accountType: 'Asset', accountCategory: 'Current Assets', description: 'Cash on hand and in bank' },
  { accountCode: '1100', accountName: 'Petty Cash', accountType: 'Asset', accountCategory: 'Current Assets', parentAccountCode: '1000' },
  { accountCode: '1200', accountName: 'Bank Account', accountType: 'Asset', accountCategory: 'Current Assets', parentAccountCode: '1000' },
  { accountCode: '1300', accountName: 'Accounts Receivable', accountType: 'Asset', accountCategory: 'Current Assets', description: 'Money owed by customers' },
  { accountCode: '1400', accountName: 'Inventory', accountType: 'Asset', accountCategory: 'Current Assets' },
  { accountCode: '1500', accountName: 'Prepaid Expenses', accountType: 'Asset', accountCategory: 'Current Assets' },
  { accountCode: '1600', accountName: 'Fixed Assets', accountType: 'Asset', accountCategory: 'Fixed Assets', description: 'Long-term tangible assets' },
  { accountCode: '1610', accountName: 'Equipment', accountType: 'Asset', accountCategory: 'Fixed Assets', parentAccountCode: '1600' },
  { accountCode: '1620', accountName: 'Furniture & Fixtures', accountType: 'Asset', accountCategory: 'Fixed Assets', parentAccountCode: '1600' },
  { accountCode: '1630', accountName: 'Vehicles', accountType: 'Asset', accountCategory: 'Fixed Assets', parentAccountCode: '1600' },
  { accountCode: '1640', accountName: 'Buildings', accountType: 'Asset', accountCategory: 'Fixed Assets', parentAccountCode: '1600' },
  { accountCode: '1650', accountName: 'Land', accountType: 'Asset', accountCategory: 'Fixed Assets', parentAccountCode: '1600' },
  { accountCode: '1700', accountName: 'Accumulated Depreciation', accountType: 'Asset', accountCategory: 'Fixed Assets', description: 'Contra asset account' },

  // LIABILITIES (2000-2999)
  { accountCode: '2000', accountName: 'Accounts Payable', accountType: 'Liability', accountCategory: 'Current Liabilities', description: 'Money owed to suppliers' },
  { accountCode: '2100', accountName: 'Accrued Expenses', accountType: 'Liability', accountCategory: 'Current Liabilities' },
  { accountCode: '2200', accountName: 'Employee Reimbursements Payable', accountType: 'Liability', accountCategory: 'Current Liabilities' },
  { accountCode: '2300', accountName: 'Taxes Payable', accountType: 'Liability', accountCategory: 'Current Liabilities' },
  { accountCode: '2310', accountName: 'Sales Tax Payable', accountType: 'Liability', accountCategory: 'Current Liabilities', parentAccountCode: '2300' },
  { accountCode: '2320', accountName: 'Income Tax Payable', accountType: 'Liability', accountCategory: 'Current Liabilities', parentAccountCode: '2300' },
  { accountCode: '2400', accountName: 'Short-term Loans', accountType: 'Liability', accountCategory: 'Current Liabilities' },
  { accountCode: '2500', accountName: 'Long-term Loans', accountType: 'Liability', accountCategory: 'Long-term Liabilities' },
  { accountCode: '2600', accountName: 'Mortgage Payable', accountType: 'Liability', accountCategory: 'Long-term Liabilities' },

  // EQUITY (3000-3999)
  { accountCode: '3000', accountName: 'Owner\'s Equity', accountType: 'Equity', accountCategory: 'Equity', description: 'Owner\'s investment in business' },
  { accountCode: '3100', accountName: 'Retained Earnings', accountType: 'Equity', accountCategory: 'Equity' },
  { accountCode: '3200', accountName: 'Common Stock', accountType: 'Equity', accountCategory: 'Equity' },
  { accountCode: '3300', accountName: 'Owner\'s Drawings', accountType: 'Equity', accountCategory: 'Equity', description: 'Withdrawals by owner' },

  // REVENUE (4000-4999)
  { accountCode: '4000', accountName: 'Sales Revenue', accountType: 'Revenue', accountCategory: 'Operating Revenue' },
  { accountCode: '4100', accountName: 'Service Revenue', accountType: 'Revenue', accountCategory: 'Operating Revenue' },
  { accountCode: '4200', accountName: 'Other Revenue', accountType: 'Revenue', accountCategory: 'Non-operating Revenue' },
  { accountCode: '4300', accountName: 'Interest Income', accountType: 'Revenue', accountCategory: 'Non-operating Revenue' },

  // EXPENSES (5000-9999)
  // Operating Expenses
  { accountCode: '5000', accountName: 'Travel Expenses', accountType: 'Expense', accountCategory: 'Operating Expenses', description: 'Business travel costs' },
  { accountCode: '5010', accountName: 'Airfare', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5000' },
  { accountCode: '5020', accountName: 'Hotel & Lodging', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5000' },
  { accountCode: '5030', accountName: 'Meals & Entertainment', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5000' },
  { accountCode: '5040', accountName: 'Ground Transportation', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5000' },

  { accountCode: '5100', accountName: 'Office Expenses', accountType: 'Expense', accountCategory: 'Operating Expenses' },
  { accountCode: '5110', accountName: 'Office Supplies', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5100' },
  { accountCode: '5120', accountName: 'Postage & Shipping', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5100' },
  { accountCode: '5130', accountName: 'Printing & Copying', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5100' },

  { accountCode: '5200', accountName: 'Technology Expenses', accountType: 'Expense', accountCategory: 'Operating Expenses' },
  { accountCode: '5210', accountName: 'Software Subscriptions', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5200' },
  { accountCode: '5220', accountName: 'IT Equipment', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5200' },
  { accountCode: '5230', accountName: 'Internet & Phone', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5200' },

  { accountCode: '5300', accountName: 'Client Entertainment', accountType: 'Expense', accountCategory: 'Operating Expenses' },

  { accountCode: '5400', accountName: 'Professional Fees', accountType: 'Expense', accountCategory: 'Operating Expenses' },
  { accountCode: '5410', accountName: 'Legal Fees', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5400' },
  { accountCode: '5420', accountName: 'Accounting Fees', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5400' },
  { accountCode: '5430', accountName: 'Consulting Fees', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5400' },

  { accountCode: '5500', accountName: 'Marketing & Advertising', accountType: 'Expense', accountCategory: 'Operating Expenses' },
  { accountCode: '5510', accountName: 'Digital Marketing', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5500' },
  { accountCode: '5520', accountName: 'Print Advertising', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5500' },
  { accountCode: '5530', accountName: 'Events & Sponsorships', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5500' },

  { accountCode: '5600', accountName: 'Utilities', accountType: 'Expense', accountCategory: 'Operating Expenses' },
  { accountCode: '5610', accountName: 'Electricity', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5600' },
  { accountCode: '5620', accountName: 'Water', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5600' },
  { accountCode: '5630', accountName: 'Gas', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5600' },

  { accountCode: '5700', accountName: 'Rent Expense', accountType: 'Expense', accountCategory: 'Operating Expenses' },

  { accountCode: '5800', accountName: 'Insurance Expense', accountType: 'Expense', accountCategory: 'Operating Expenses' },

  { accountCode: '5900', accountName: 'Vehicle Expenses', accountType: 'Expense', accountCategory: 'Operating Expenses' },
  { accountCode: '5910', accountName: 'Fuel', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5900' },
  { accountCode: '5920', accountName: 'Maintenance & Repairs', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5900' },
  { accountCode: '5930', accountName: 'Vehicle Insurance', accountType: 'Expense', accountCategory: 'Operating Expenses', parentAccountCode: '5900' },

  // Personnel Expenses
  { accountCode: '6000', accountName: 'Salaries & Wages', accountType: 'Expense', accountCategory: 'Personnel Expenses' },
  { accountCode: '6100', accountName: 'Employee Benefits', accountType: 'Expense', accountCategory: 'Personnel Expenses' },
  { accountCode: '6200', accountName: 'Payroll Taxes', accountType: 'Expense', accountCategory: 'Personnel Expenses' },
  { accountCode: '6300', accountName: 'Training & Development', accountType: 'Expense', accountCategory: 'Personnel Expenses' },
  { accountCode: '6400', accountName: 'Recruitment Expenses', accountType: 'Expense', accountCategory: 'Personnel Expenses' },

  // Other Expenses
  { accountCode: '7000', accountName: 'Depreciation Expense', accountType: 'Expense', accountCategory: 'Non-operating Expenses' },
  { accountCode: '7100', accountName: 'Interest Expense', accountType: 'Expense', accountCategory: 'Non-operating Expenses' },
  { accountCode: '7200', accountName: 'Bank Charges', accountType: 'Expense', accountCategory: 'Operating Expenses' },
  { accountCode: '7300', accountName: 'Bad Debt Expense', accountType: 'Expense', accountCategory: 'Operating Expenses' },
  { accountCode: '7400', accountName: 'Miscellaneous Expense', accountType: 'Expense', accountCategory: 'Operating Expenses' },
];

const seedDefaultGeneralLedger = async () => {
  try {
    console.log('🌱 Seeding default general ledger template...');

    // Check if default template already exists
    const existingCount = await GeneralLedger.count({
      where: { isDefault: true, companyId: DEFAULT_TEMPLATE_ID }
    });

    if (existingCount > 0) {
      console.log('⚠️  Default general ledger template already exists. Skipping seed.');
      return;
    }

    // Prepare data for bulk insert
    const ledgerData = defaultGeneralLedgerTemplate.map(item => ({
      ...item,
      companyId: DEFAULT_TEMPLATE_ID,
      balance: 0,
      isDefault: true,
      isActive: true
    }));

    await GeneralLedger.bulkCreate(ledgerData);

    console.log(`✅ Successfully seeded ${ledgerData.length} default general ledger accounts`);
  } catch (error) {
    console.error('❌ Error seeding default general ledger:', error.message);
    throw error;
  }
};

module.exports = { seedDefaultGeneralLedger, defaultGeneralLedgerTemplate, DEFAULT_TEMPLATE_ID };
