'use strict';
const { Model, UUIDV4 } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Company extends Model {
    static associate(models) {
      Company.hasMany(models.Admin, {
        foreignKey: 'companyId',
        as: 'admins'
      });
      Company.hasMany(models.Employee, {
        foreignKey: 'companyId',
        as: 'employees'
      });
      Company.hasMany(models.Department, {
        foreignKey: 'companyId',
        as: 'departments'
      });
      Company.hasMany(models.GeneralLedger, {
        foreignKey: 'companyId',
        as: 'generalLedgers',
        constraints: false // Disable FK constraint to allow special UUID for default templates
      });
      Company.hasOne(models.Subscription, {
        foreignKey: 'companyId',
        as: 'subscription'
      });
    }
  }

  Company.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    industry: {
      type: DataTypes.STRING,
      allowNull: true
    },
    companySize: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: '1-10, 11-50, 51-200, 201-500, 500+'
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true
    },
    country: {
      type: DataTypes.STRING,
      allowNull: true
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    currency: {
      type: DataTypes.STRING,
      defaultValue: 'NGN',
      allowNull: false
    },
    logo: {
      type: DataTypes.STRING,
      allowNull: true
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    onboardingCompleted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    generalLedgerSetup: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'default, custom, skipped'
    }
  }, {
    sequelize,
    modelName: 'Company',
    timestamps: true
  });

  return Company;
};
