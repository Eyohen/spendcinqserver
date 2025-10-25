'use strict';
const { Model, UUIDV4 } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Subscription extends Model {
    static associate(models) {
      Subscription.belongsTo(models.Company, {
        foreignKey: 'companyId',
        as: 'company'
      });
    }
  }

  Subscription.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: {
        model: 'Companies',
        key: 'id'
      }
    },
    plan: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Starter, Professional, Enterprise'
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
    billingCycle: {
      type: DataTypes.STRING,
      defaultValue: 'monthly',
      comment: 'monthly, yearly'
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'trial',
      comment: 'trial, active, suspended, cancelled'
    },
    employeeLimit: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Max employees allowed (null for unlimited)'
    },
    transactionLimit: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Max transactions per month (null for unlimited)'
    },
    currentEmployees: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    currentTransactions: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    trialEndsAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    currentPeriodStart: {
      type: DataTypes.DATE,
      allowNull: true
    },
    currentPeriodEnd: {
      type: DataTypes.DATE,
      allowNull: true
    },
    cancelledAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    paystackCustomerCode: {
      type: DataTypes.STRING,
      allowNull: true
    },
    paystackSubscriptionCode: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Subscription',
    timestamps: true
  });

  return Subscription;
};
