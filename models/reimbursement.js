'use strict';
const { Model, UUIDV4 } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Reimbursement extends Model {
    static associate(models) {
      Reimbursement.belongsTo(models.Transaction, {
        foreignKey: 'transactionId',
        as: 'transaction'
      });
      Reimbursement.belongsTo(models.Employee, {
        foreignKey: 'employeeId',
        as: 'employee'
      });
      Reimbursement.belongsTo(models.Company, {
        foreignKey: 'companyId',
        as: 'company'
      });
    }
  }

  Reimbursement.init({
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
    transactionId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Transactions',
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
    reimbursementNumber: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      comment: 'Auto-generated reimbursement reference'
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    method: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Direct Deposit, Corporate Card, Check'
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'pending',
      comment: 'pending, processing, completed, failed'
    },
    paymentReference: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Bank transfer reference or check number'
    },
    processedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Reimbursement',
    timestamps: true
  });

  return Reimbursement;
};
