'use strict';
const { Model, UUIDV4 } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Approval extends Model {
    static associate(models) {
      Approval.belongsTo(models.Transaction, {
        foreignKey: 'transactionId',
        as: 'transaction'
      });
      Approval.belongsTo(models.Employee, {
        foreignKey: 'approverId',
        as: 'approver'
      });
    }
  }

  Approval.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    transactionId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Transactions',
        key: 'id'
      }
    },
    approverId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'Employees',
        key: 'id'
      },
      comment: 'Null if system auto-approved'
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'pending, approved, rejected'
    },
    comments: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    approvedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    level: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 1,
      comment: 'Approval level for multi-level approvals'
    }
  }, {
    sequelize,
    modelName: 'Approval',
    timestamps: true
  });

  return Approval;
};
