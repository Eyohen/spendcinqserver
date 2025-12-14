'use strict';
const { Model, UUIDV4 } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class GeneralLedger extends Model {
    static associate(models) {
      GeneralLedger.belongsTo(models.Company, {
        foreignKey: 'companyId',
        as: 'company',
        constraints: false // Disable foreign key constraint to allow special UUID for defaults
      });
    }
  }

  GeneralLedger.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: 'Use special UUID 00000000-0000-0000-0000-000000000000 for default templates'
    },
    accountCode: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'e.g., 1000, 2000, 5100'
    },
    accountName: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'e.g., Cash, Accounts Payable, Travel Expenses'
    },
    accountType: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Asset, Liability, Equity, Revenue, Expense'
    },
    accountCategory: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'e.g., Current Assets, Fixed Assets, Operating Expenses'
    },
    parentAccountCode: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'For hierarchical chart of accounts'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    balance: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
      defaultValue: 0
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: {},
      comment: 'Stores all additional custom fields from uploaded GL files (Report Code, Tax Code, etc.)'
    },
    isDefault: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'True for system-provided default templates'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  }, {
    sequelize,
    modelName: 'GeneralLedger',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['companyId', 'accountCode']
      }
    ]
  });

  return GeneralLedger;
};
