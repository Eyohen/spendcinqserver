// controller/receiptController.js
const db = require('../models');
const { Receipt, Transaction } = db;
const { uploadToCloudinary } = require('../middleware/cloudinary');

// Upload receipt
const uploadReceipt = async (req, res) => {
  try {
    const { transactionId, uploadedBy, uploadMethod } = req.body;

    // Check if transaction exists
    const transaction = await Transaction.findByPk(transactionId);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    // File should be uploaded via multer middleware
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    // Upload to Cloudinary
    const cloudinaryResult = await uploadToCloudinary(req.file.buffer, {
      folder: 'spendcinq-receipts',
      resource_type: 'auto'
    });

    const receipt = await Receipt.create({
      transactionId,
      uploadedBy,
      fileUrl: cloudinaryResult.url,
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      uploadMethod: uploadMethod || 'file_upload',
      ocrProcessed: false
    });

    res.status(201).json({
      success: true,
      message: 'Receipt uploaded successfully',
      receipt
    });
  } catch (error) {
    console.error('Receipt upload error:', error);
    res.status(500).json({ success: false, message: 'Failed to upload receipt', error: error.message });
  }
};

// Get receipts for a transaction
const getTransactionReceipts = async (req, res) => {
  try {
    const { transactionId } = req.params;

    const receipts = await Receipt.findAll({
      where: { transactionId },
      order: [['createdAt', 'DESC']]
    });

    res.json({ success: true, receipts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get receipts', error: error.message });
  }
};

// Delete receipt
const deleteReceipt = async (req, res) => {
  try {
    const { id } = req.params;

    const receipt = await Receipt.findByPk(id);
    if (!receipt) {
      return res.status(404).json({ success: false, message: 'Receipt not found' });
    }

    // TODO: Delete from Cloudinary
    // await cloudinary.uploader.destroy(publicId);

    await receipt.destroy();

    res.json({ success: true, message: 'Receipt deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete receipt', error: error.message });
  }
};

// Process OCR on receipt
const processOCR = async (req, res) => {
  try {
    const { id } = req.params;
    const { ocrData } = req.body;

    const receipt = await Receipt.findByPk(id);
    if (!receipt) {
      return res.status(404).json({ success: false, message: 'Receipt not found' });
    }

    await receipt.update({
      ocrData,
      ocrProcessed: true
    });

    res.json({
      success: true,
      message: 'OCR data processed successfully',
      ocrData
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to process OCR', error: error.message });
  }
};

module.exports = {
  uploadReceipt,
  getTransactionReceipts,
  deleteReceipt,
  processOCR
};
