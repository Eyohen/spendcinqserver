'use strict';
const { Model, UUIDV4 } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Transaction extends Model {
    static associate(models) {
      Transaction.belongsTo(models.Company, {
        foreignKey: 'companyId',
        as: 'company'
      });
      Transaction.belongsTo(models.Employee, {
        foreignKey: 'employeeId',
        as: 'employee'
      });
      Transaction.belongsTo(models.Department, {
        foreignKey: 'departmentId',
        as: 'department'
      });
      Transaction.belongsTo(models.ExpenseCategory, {
        foreignKey: 'categoryId',
        as: 'category'
      });
      Transaction.hasMany(models.Receipt, {
        foreignKey: 'transactionId',
        as: 'receipts'
      });
      Transaction.hasMany(models.Approval, {
        foreignKey: 'transactionId',
        as: 'approvals'
      });
      Transaction.hasOne(models.Reimbursement, {
        foreignKey: 'transactionId',
        as: 'reimbursement'
      });
      Transaction.hasMany(models.GLTransaction, {
        foreignKey: 'transactionId',
        as: 'glTransactions'
      });
    }
  }

  Transaction.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Companies',
        key: 'id'
      }
    },
    employeeId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Employees',
        key: 'id'
      }
    },
    departmentId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'Departments',
        key: 'id'
      }
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'ExpenseCategories',
        key: 'id'
      }
    },
    transactionNumber: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      comment: 'Auto-generated transaction reference number'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    currency: {
      type: DataTypes.STRING,
      defaultValue: 'NGN',
      allowNull: false
    },
    exchangeRate: {
      type: DataTypes.DECIMAL(10, 4),
      allowNull: true,
      defaultValue: 1
    },
    taxAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: 0
    },
    merchantName: {
      type: DataTypes.STRING,
      allowNull: true
    },
    paymentMethod: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Corporate Card, Personal Card, Cash, Bank Transfer'
    },
    transactionDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'pending',
      comment: 'pending, approved, reconciled, rejected'
    },
    priority: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: 'medium',
      comment: 'low, medium, high'
    },
    billable: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    clientCode: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Client identifier for billable expenses'
    },
    projectCode: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Project identifier for billable expenses'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    rejectionReason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    approvedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    rejectedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    reconciledAt: {
      type: DataTypes.DATE,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Transaction',
    timestamps: true
  });

  return Transaction;
};
