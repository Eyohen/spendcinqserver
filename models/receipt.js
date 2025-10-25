'use strict';
const { Model, UUIDV4 } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Receipt extends Model {
    static associate(models) {
      Receipt.belongsTo(models.Transaction, {
        foreignKey: 'transactionId',
        as: 'transaction'
      });
      Receipt.belongsTo(models.Employee, {
        foreignKey: 'uploadedBy',
        as: 'uploader'
      });
    }
  }

  Receipt.init({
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
    uploadedBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Employees',
        key: 'id'
      }
    },
    fileUrl: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Cloudinary URL'
    },
    fileName: {
      type: DataTypes.STRING,
      allowNull: true
    },
    fileType: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'image/jpeg, image/png, application/pdf'
    },
    fileSize: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Size in bytes'
    },
    ocrData: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Extracted data from OCR processing'
    },
    ocrProcessed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    uploadMethod: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'camera, file_upload, scan'
    }
  }, {
    sequelize,
    modelName: 'Receipt',
    timestamps: true
  });

  return Receipt;
};
