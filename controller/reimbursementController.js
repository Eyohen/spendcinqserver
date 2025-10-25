// controller/reimbursementController.js
const db = require('../models');
const { Reimbursement, Transaction, Employee, Company } = db;
const { Op } = require('sequelize');

// Get all reimbursements
const getReimbursements = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { status, employeeId } = req.query;

    const where = { companyId };

    if (status) {
      where.status = status;
    }

    if (employeeId) {
      where.employeeId = employeeId;
    }

    const reimbursements = await Reimbursement.findAll({
      where,
      include: [
        {
          model: Employee,
          as: 'employee',
          attributes: ['id', 'firstName', 'lastName', 'email', 'employeeId', 'bankName', 'accountNumber', 'accountName']
        },
        {
          model: Transaction,
          as: 'transaction',
          attributes: ['id', 'transactionNumber', 'description', 'amount', 'transactionDate']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({ success: true, reimbursements });
  } catch (error) {
    console.error('Get reimbursements error:', error);
    res.status(500).json({ success: false, message: 'Failed to get reimbursements', error: error.message });
  }
};

// Get single reimbursement
const getReimbursement = async (req, res) => {
  try {
    const { id } = req.params;

    const reimbursement = await Reimbursement.findByPk(id, {
      include: [
        {
          model: Employee,
          as: 'employee',
          attributes: { exclude: ['password'] }
        },
        {
          model: Transaction,
          as: 'transaction'
        }
      ]
    });

    if (!reimbursement) {
      return res.status(404).json({ success: false, message: 'Reimbursement not found' });
    }

    res.json({ success: true, reimbursement });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get reimbursement', error: error.message });
  }
};

// Process reimbursement payment
const processReimbursement = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentReference, notes } = req.body;

    const reimbursement = await Reimbursement.findByPk(id);
    if (!reimbursement) {
      return res.status(404).json({ success: false, message: 'Reimbursement not found' });
    }

    if (reimbursement.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Reimbursement is not pending' });
    }

    await reimbursement.update({
      status: 'processing',
      processedAt: new Date(),
      paymentReference,
      notes
    });

    res.json({
      success: true,
      message: 'Reimbursement is being processed',
      reimbursement
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to process reimbursement', error: error.message });
  }
};

// Complete reimbursement
const completeReimbursement = async (req, res) => {
  try {
    const { id } = req.params;

    const reimbursement = await Reimbursement.findByPk(id);
    if (!reimbursement) {
      return res.status(404).json({ success: false, message: 'Reimbursement not found' });
    }

    await reimbursement.update({
      status: 'completed',
      completedAt: new Date()
    });

    res.json({
      success: true,
      message: 'Reimbursement completed successfully',
      reimbursement
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to complete reimbursement', error: error.message });
  }
};

// Get reimbursement summary for employee
const getEmployeeReimbursementSummary = async (req, res) => {
  try {
    const { employeeId } = req.params;

    const reimbursements = await Reimbursement.findAll({
      where: { employeeId }
    });

    const pending = reimbursements.filter(r => r.status === 'pending').reduce((sum, r) => sum + parseFloat(r.amount), 0);
    const processing = reimbursements.filter(r => r.status === 'processing').reduce((sum, r) => sum + parseFloat(r.amount), 0);
    const completed = reimbursements.filter(r => r.status === 'completed').reduce((sum, r) => sum + parseFloat(r.amount), 0);

    // Get last payment
    const lastPayment = reimbursements
      .filter(r => r.status === 'completed')
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))[0];

    res.json({
      success: true,
      summary: {
        pending,
        processing,
        completed,
        totalReimbursements: reimbursements.length,
        lastPayment: lastPayment ? {
          amount: lastPayment.amount,
          date: lastPayment.completedAt,
          reference: lastPayment.paymentReference
        } : null
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get reimbursement summary', error: error.message });
  }
};

module.exports = {
  getReimbursements,
  getReimbursement,
  processReimbursement,
  completeReimbursement,
  getEmployeeReimbursementSummary
};
