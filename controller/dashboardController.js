// controller/dashboardController.js
const db = require('../models');
const { Transaction, Employee, Department, ExpenseCategory, Reimbursement, Company } = db;
const { Op } = require('sequelize');

// Get dashboard analytics
const getDashboardAnalytics = async (req, res) => {
  try {
    const { companyId } = req.params;

    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Total expenses (all time)
    const allTransactions = await Transaction.findAll({
      where: { companyId, status: { [Op.in]: ['approved', 'reconciled'] } }
    });
    const totalExpenses = allTransactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

    // This month expenses
    const monthTransactions = await Transaction.findAll({
      where: {
        companyId,
        status: { [Op.in]: ['approved', 'reconciled'] },
        transactionDate: { [Op.between]: [firstDayOfMonth, lastDayOfMonth] }
      }
    });
    const thisMonthExpenses = monthTransactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

    // Pending approvals
    const pendingTransactions = await Transaction.findAll({
      where: { companyId, status: 'pending' }
    });
    const pendingApprovals = pendingTransactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
    const pendingCount = pendingTransactions.length;

    // Reimbursements due
    const dueReimbursements = await Reimbursement.findAll({
      where: { companyId, status: { [Op.in]: ['pending', 'processing'] } }
    });
    const reimbursementsDue = dueReimbursements.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);

    // Calculate days waiting for pending transactions
    const approvalQueue = pendingTransactions.map(t => {
      const daysWaiting = Math.floor((now - new Date(t.createdAt)) / (1000 * 60 * 60 * 24));
      return {
        id: t.id,
        transactionNumber: t.transactionNumber,
        description: t.description,
        amount: t.amount,
        priority: t.priority,
        daysWaiting
      };
    }).sort((a, b) => b.daysWaiting - a.daysWaiting).slice(0, 5);

    res.json({
      success: true,
      analytics: {
        totalExpenses,
        thisMonthExpenses,
        pendingApprovals,
        pendingCount,
        reimbursementsDue,
        approvalQueue
      }
    });
  } catch (error) {
    console.error('Dashboard analytics error:', error);
    res.status(500).json({ success: false, message: 'Failed to get dashboard analytics', error: error.message });
  }
};

// Get monthly expense trends
const getMonthlyTrends = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { months = 6 } = req.query;

    const trends = [];
    const now = new Date();

    for (let i = parseInt(months) - 1; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextMonthDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

      const transactions = await Transaction.findAll({
        where: {
          companyId,
          status: { [Op.in]: ['approved', 'reconciled'] },
          transactionDate: { [Op.gte]: monthDate, [Op.lt]: nextMonthDate }
        }
      });

      const total = transactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

      trends.push({
        month: monthDate.toLocaleString('default', { month: 'short', year: 'numeric' }),
        amount: total,
        transactionCount: transactions.length
      });
    }

    res.json({ success: true, trends });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get monthly trends', error: error.message });
  }
};

// Get category breakdown
const getCategoryBreakdown = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { startDate, endDate } = req.query;

    const where = {
      companyId,
      status: { [Op.in]: ['approved', 'reconciled'] }
    };

    if (startDate && endDate) {
      where.transactionDate = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    }

    const transactions = await Transaction.findAll({
      where,
      include: [{
        model: ExpenseCategory,
        as: 'category',
        attributes: ['id', 'name', 'color', 'icon']
      }]
    });

    // Group by category
    const categoryMap = {};
    transactions.forEach(t => {
      const categoryName = t.category?.name || 'Uncategorized';
      if (!categoryMap[categoryName]) {
        categoryMap[categoryName] = {
          name: categoryName,
          color: t.category?.color || '#6b7280',
          icon: t.category?.icon || 'more-horizontal',
          amount: 0,
          count: 0
        };
      }
      categoryMap[categoryName].amount += parseFloat(t.amount || 0);
      categoryMap[categoryName].count += 1;
    });

    const breakdown = Object.values(categoryMap).sort((a, b) => b.amount - a.amount);

    res.json({ success: true, breakdown });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get category breakdown', error: error.message });
  }
};

// Get department budget utilization
const getDepartmentBudgets = async (req, res) => {
  try {
    const { companyId } = req.params;

    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const departments = await Department.findAll({
      where: { companyId, isActive: true }
    });

    const budgetData = await Promise.all(departments.map(async (dept) => {
      const transactions = await Transaction.findAll({
        where: {
          departmentId: dept.id,
          status: { [Op.in]: ['approved', 'reconciled'] },
          transactionDate: { [Op.between]: [firstDayOfMonth, lastDayOfMonth] }
        }
      });

      const spent = transactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
      const budget = parseFloat(dept.monthlyBudget || 0);
      const utilization = budget > 0 ? (spent / budget) * 100 : 0;

      return {
        department: dept.name,
        budget,
        spent,
        utilization: Math.round(utilization)
      };
    }));

    res.json({ success: true, departments: budgetData });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get department budgets', error: error.message });
  }
};

// Get recent transactions
const getRecentTransactions = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { limit = 5 } = req.query;

    const transactions = await Transaction.findAll({
      where: { companyId },
      include: [
        {
          model: Employee,
          as: 'employee',
          attributes: ['id', 'firstName', 'lastName']
        },
        {
          model: Department,
          as: 'department',
          attributes: ['id', 'name']
        },
        {
          model: ExpenseCategory,
          as: 'category',
          attributes: ['id', 'name']
        },
        {
          model: Receipt,
          as: 'receipts'
        }
      ],
      order: [['transactionDate', 'DESC']],
      limit: parseInt(limit)
    });

    res.json({ success: true, transactions });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get recent transactions', error: error.message });
  }
};

// Get top employees by spending
const getTopEmployees = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { limit = 10, startDate, endDate } = req.query;

    const where = {
      companyId,
      status: { [Op.in]: ['approved', 'reconciled'] }
    };

    if (startDate && endDate) {
      where.transactionDate = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    }

    const transactions = await Transaction.findAll({
      where,
      include: [{
        model: Employee,
        as: 'employee',
        attributes: ['id', 'firstName', 'lastName', 'email']
      }]
    });

    // Group by employee
    const employeeMap = {};
    transactions.forEach(t => {
      const empId = t.employee?.id;
      if (!empId) return;

      if (!employeeMap[empId]) {
        employeeMap[empId] = {
          employee: {
            id: t.employee.id,
            name: `${t.employee.firstName} ${t.employee.lastName}`,
            email: t.employee.email
          },
          totalSpent: 0,
          transactionCount: 0
        };
      }
      employeeMap[empId].totalSpent += parseFloat(t.amount || 0);
      employeeMap[empId].transactionCount += 1;
    });

    const topEmployees = Object.values(employeeMap)
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, parseInt(limit));

    res.json({ success: true, topEmployees });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get top employees', error: error.message });
  }
};

module.exports = {
  getDashboardAnalytics,
  getMonthlyTrends,
  getCategoryBreakdown,
  getDepartmentBudgets,
  getRecentTransactions,
  getTopEmployees
};
