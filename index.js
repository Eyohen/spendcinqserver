//index.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const db = require('./models');
const { seedDefaultGeneralLedger } = require('./seeders/defaultGeneralLedger');

// Route imports
const authRoutes = require('./routes/authRoutes');
const onboardingRoutes = require('./routes/onboardingRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const receiptRoutes = require('./routes/receiptRoutes');
const reimbursementRoutes = require('./routes/reimbursementRoutes');
const generalLedgerRoutes = require('./routes/generalLedgerRoutes');



const app = express();
const port = process.env.API_PORT || 9000;
app.use(cors());

app.use(helmet());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'SpendCinq API is running',
    timestamp: new Date().toISOString()
  });
});

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/receipts', receiptRoutes);
app.use('/api/reimbursements', reimbursementRoutes);
app.use('/api/general-ledger', generalLedgerRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Database connection and server startup
db.sequelize
  .authenticate()
  .then(() => {
    console.log(`✅ Database connection established successfully... ${process.env.NODE_ENV}`);
    
    // Sync database (using force in development - data will be reset on each restart)
    // For production, use migrations instead
    return db.sequelize.sync({ force: process.env.NODE_ENV === 'development' });
  })
  .then(() => {
    console.log('✅ All models synchronized successfully');

    // Seed default general ledger
    return seedDefaultGeneralLedger();
  })
  .then(() => {
    // Start server
    app.listen(port, () => {
      console.log(`🚀 SpendCinq API listening on port ${port}`);
      console.log(`🌍 Health check: http://localhost:${port}/api/health`);
    });
  })
  .catch((err) => {
    console.error('❌ Unable to connect to the database:', err.message);
    
    if (err.name === 'SequelizeConnectionError' || err.name === 'SequelizeConnectionRefusedError') {
      console.error('📡 Database connection refused. Please check your database configuration.');
    } else {
      console.error('💥 Database error:', err.message);
    }
    
    process.exit(1);
  });

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('📴 SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('📴 SIGINT received, shutting down gracefully');
  process.exit(0);
});

module.exports = app;
