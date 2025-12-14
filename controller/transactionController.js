// controller/transactionController.js
const db = require('../models');
const { Transaction, Employee, Department, ExpenseCategory, Receipt, Approval, Reimbursement, Company } = db;
const { Op } = require('sequelize');

// Generate transaction number
const generateTransactionNumber = () => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `TXN${timestamp}${random}`;
};

// Get all transactions
const getTransactions = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { status, category, department, startDate, endDate, search, employeeId } = req.query;

    const where = { companyId };

    // Apply filters
    if (status) {
      where.status = status;
    }

    if (category) {
      where.categoryId = category;
    }

    if (department) {
      where.departmentId = department;
    }

    if (employeeId) {
      where.employeeId = employeeId;
    }

    if (startDate && endDate) {
      where.transactionDate = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    if (search) {
      where[Op.or] = [
        { description: { [Op.iLike]: `%${search}%` } },
        { merchantName: { [Op.iLike]: `%${search}%` } },
        { transactionNumber: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const transactions = await Transaction.findAll({
      where,
      include: [
        {
          model: Employee,
          as: 'employee',
          attributes: ['id', 'firstName', 'lastName', 'email', 'employeeId']
        },
        {
          model: Department,
          as: 'department',
          attributes: ['id', 'name']
        },
        {
          model: ExpenseCategory,
          as: 'category',
          attributes: ['id', 'name', 'icon', 'color']
        },
        {
          model: Receipt,
          as: 'receipts'
        },
        {
          model: Approval,
          as: 'approvals',
          include: [{
            model: Employee,
            as: 'approver',
            attributes: ['id', 'firstName', 'lastName']
          }]
        }
      ],
      order: [['transactionDate', 'DESC']]
    });

    res.json({ success: true, transactions });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ success: false, message: 'Failed to get transactions', error: error.message });
  }
};

// Get single transaction
const getTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    const transaction = await Transaction.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          attributes: { exclude: ['password'] }
        },
        {
          model: Department,
          as: 'department'
        },
        {
          model: ExpenseCategory,
          as: 'category'
        },
        {
          model: Receipt,
          as: 'receipts'
        },
        {
          model: Approval,
          as: 'approvals',
          include: [{
            model: Employee,
            as: 'approver',
            attributes: ['id', 'firstName', 'lastName', 'email']
          }]
        },
        {
          model: Reimbursement,
          as: 'reimbursement'
        }
      ]
    });

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    res.json({ success: true, transaction });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get transaction', error: error.message });
  }
};

// Create transaction (expense submission)
const createTransaction = async (req, res) => {
  try {
    const {
      companyId,
      employeeId,
      departmentId,
      categoryId,
      description,
      amount,
      currency,
      taxAmount,
      merchantName,
      paymentMethod,
      transactionDate,
      billable,
      clientCode,
      projectCode,
      notes
    } = req.body;

    const transactionNumber = generateTransactionNumber();

    const transaction = await Transaction.create({
      companyId,
      employeeId,
      departmentId,
      categoryId,
      transactionNumber,
      description,
      amount,
      currency: currency || 'NGN',
      exchangeRate: 1,
      taxAmount: taxAmount || 0,
      merchantName,
      paymentMethod,
      transactionDate: transactionDate || new Date(),
      status: 'pending',
      priority: 'medium',
      billable: billable || false,
      clientCode,
      projectCode,
      notes
    });

    // Create initial approval record
    await Approval.create({
      transactionId: transaction.id,
      status: 'pending',
      level: 1
    });

    res.status(201).json({
      success: true,
      message: 'Transaction created successfully',
      transaction
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ success: false, message: 'Failed to create transaction', error: error.message });
  }
};

// Approve transaction
const approveTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { approverId, comments } = req.body;

    const transaction = await Transaction.findByPk(id);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (transaction.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Transaction is not pending approval' });
    }

    // Check if approverId is an employee (for foreign key constraint)
    let validApproverId = null;
    if (approverId) {
      const approverEmployee = await Employee.findByPk(approverId);
      if (approverEmployee) {
        validApproverId = approverId;
      }
      // If not an employee (e.g., admin user), leave as null
    }

    // Update transaction status
    await transaction.update({
      status: 'approved',
      approvedAt: new Date()
    });

    // Update approval record
    await Approval.update(
      {
        status: 'approved',
        approverId: validApproverId,
        comments,
        approvedAt: new Date()
      },
      {
        where: { transactionId: id, status: 'pending' }
      }
    );

    // Create reimbursement record if payment method requires it
    if (['Personal Card', 'Cash'].includes(transaction.paymentMethod)) {
      const employee = await Employee.findByPk(transaction.employeeId);

      const reimbursementNumber = `REIMB${Date.now().toString().slice(-10)}`;

      await Reimbursement.create({
        companyId: transaction.companyId,
        transactionId: transaction.id,
        employeeId: transaction.employeeId,
        reimbursementNumber,
        amount: transaction.amount,
        method: employee.reimbursementMethod || 'Direct Deposit',
        status: 'pending'
      });
    }

    res.json({ success: true, message: 'Transaction approved successfully' });
  } catch (error) {
    console.error('Approve transaction error:', error);
    res.status(500).json({ success: false, message: 'Failed to approve transaction', error: error.message });
  }
};

// Reject transaction
const rejectTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { approverId, rejectionReason } = req.body;

    const transaction = await Transaction.findByPk(id);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (transaction.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Transaction is not pending approval' });
    }

    // Check if approverId is an employee (for foreign key constraint)
    let validApproverId = null;
    if (approverId) {
      const approverEmployee = await Employee.findByPk(approverId);
      if (approverEmployee) {
        validApproverId = approverId;
      }
      // If not an employee (e.g., admin user), leave as null
    }

    // Update transaction status
    await transaction.update({
      status: 'rejected',
      rejectionReason,
      rejectedAt: new Date()
    });

    // Update approval record
    await Approval.update(
      {
        status: 'rejected',
        approverId: validApproverId,
        comments: rejectionReason,
        approvedAt: new Date()
      },
      {
        where: { transactionId: id, status: 'pending' }
      }
    );

    res.json({ success: true, message: 'Transaction rejected' });
  } catch (error) {
    console.error('Reject transaction error:', error);
    res.status(500).json({ success: false, message: 'Failed to reject transaction', error: error.message });
  }
};

// Bulk approve transactions
const bulkApprove = async (req, res) => {
  try {
    const { transactionIds, approverId } = req.body;

    await Transaction.update(
      {
        status: 'approved',
        approvedAt: new Date()
      },
      {
        where: {
          id: { [Op.in]: transactionIds },
          status: 'pending'
        }
      }
    );

    await Approval.update(
      {
        status: 'approved',
        approverId,
        approvedAt: new Date()
      },
      {
        where: {
          transactionId: { [Op.in]: transactionIds },
          status: 'pending'
        }
      }
    );

    res.json({ success: true, message: 'Transactions approved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to bulk approve', error: error.message });
  }
};

// Reconcile transaction
const reconcileTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    const transaction = await Transaction.findByPk(id);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (transaction.status !== 'approved') {
      return res.status(400).json({ success: false, message: 'Transaction must be approved before reconciliation' });
    }

    await transaction.update({
      status: 'reconciled',
      reconciledAt: new Date()
    });

    res.json({ success: true, message: 'Transaction reconciled successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reconcile transaction', error: error.message });
  }
};

// Update transaction (only allowed for pending transactions)
const updateTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      description,
      amount,
      merchantName,
      paymentMethod,
      transactionDate,
      categoryId,
      notes
    } = req.body;

    const transaction = await Transaction.findByPk(id);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    // Only allow editing pending transactions
    if (transaction.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending transactions can be edited'
      });
    }

    // Update the transaction
    await transaction.update({
      description: description || transaction.description,
      amount: amount || transaction.amount,
      merchantName: merchantName !== undefined ? merchantName : transaction.merchantName,
      paymentMethod: paymentMethod || transaction.paymentMethod,
      transactionDate: transactionDate || transaction.transactionDate,
      categoryId: categoryId !== undefined ? categoryId : transaction.categoryId,
      notes: notes !== undefined ? notes : transaction.notes
    });

    // Fetch updated transaction with associations
    const updatedTransaction = await Transaction.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          attributes: ['id', 'firstName', 'lastName', 'email', 'employeeId']
        },
        {
          model: Department,
          as: 'department',
          attributes: ['id', 'name']
        },
        {
          model: ExpenseCategory,
          as: 'category',
          attributes: ['id', 'name', 'icon', 'color']
        },
        {
          model: Receipt,
          as: 'receipts'
        }
      ]
    });

    res.json({
      success: true,
      message: 'Transaction updated successfully',
      transaction: updatedTransaction
    });
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({ success: false, message: 'Failed to update transaction', error: error.message });
  }
};

module.exports = {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  approveTransaction,
  rejectTransaction,
  bulkApprove,
  reconcileTransaction
};
