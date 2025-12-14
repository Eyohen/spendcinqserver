'use strict';
const { Model, UUIDV4 } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class GLTransaction extends Model {
    static associate(models) {
      GLTransaction.belongsTo(models.Transaction, {
        foreignKey: 'transactionId',
        as: 'transaction'
      });
      GLTransaction.belongsTo(models.GeneralLedger, {
        foreignKey: 'glAccountId',
        as: 'glAccount'
      });
      GLTransaction.belongsTo(models.Company, {
        foreignKey: 'companyId',
        as: 'company'
      });
    }
  }

  GLTransaction.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: 'Company this GL transaction belongs to'
    },
    transactionId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: 'Reference to the expense transaction'
    },
    glAccountId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: 'Reference to the GL account'
    },
    amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      comment: 'Transaction amount'
    },
    debitCredit: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Debit or Credit entry',
      validate: {
        isIn: [['Debit', 'Credit']]
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Description of the GL entry'
    },
    postingDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      comment: 'Date the entry was posted to GL'
    },
    isReconciled: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'Whether this entry has been reconciled'
    }
  }, {
    sequelize,
    modelName: 'GLTransaction',
    timestamps: true,
    indexes: [
      {
        fields: ['companyId']
      },
      {
        fields: ['transactionId']
      },
      {
        fields: ['glAccountId']
      },
      {
        fields: ['postingDate']
      }
    ]
  });

  return GLTransaction;
};
