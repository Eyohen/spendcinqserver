// controller/authController.js
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../models');
const { Admin, Employee, Company } = db;

const generateToken = (userId, type) => {
  return jwt.sign({ id: userId, type }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// Admin Login
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find admin
    const admin = await Admin.findOne({
      where: { email },
      include: [{
        model: Company,
        as: 'company'
      }]
    });

    if (!admin) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if admin is active
    if (!admin.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    // Check password
    const isValidPassword = await admin.validatePassword(password);
    if (!isValidPassword) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Update last login
    await admin.update({ lastLogin: new Date() });

    // Generate token
    const token = generateToken(admin.id, 'admin');

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: admin.id,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        role: admin.role,
        companyId: admin.companyId,
        company: admin.company,
        type: 'admin'
      },
      access_token: token
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ success: false, message: 'Login failed', error: error.message });
  }
};

// Employee Login
const employeeLogin = async (req, res) => {
  try {
    const { employeeId, password } = req.body;

    // Find employee
    const employee = await Employee.findOne({
      where: { employeeId },
      include: [
        {
          model: Company,
          as: 'company'
        },
        {
          model: db.Department,
          as: 'department'
        }
      ]
    });

    if (!employee) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if employee is active
    if (!employee.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    // Check password
    const isValidPassword = await employee.validatePassword(password);
    if (!isValidPassword) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Update last login
    await employee.update({ lastLogin: new Date() });

    // Generate token
    const token = generateToken(employee.id, 'employee');

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: employee.id,
        employeeId: employee.employeeId,
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        phone: employee.phone,
        position: employee.position,
        department: employee.department,
        companyId: employee.companyId,
        company: employee.company,
        monthlySpendingLimit: employee.monthlySpendingLimit,
        approvalLimit: employee.approvalLimit,
        type: 'employee'
      },
      access_token: token
    });
  } catch (error) {
    console.error('Employee login error:', error);
    res.status(500).json({ success: false, message: 'Login failed', error: error.message });
  }
};

// Get Admin Profile
const getAdminProfile = async (req, res) => {
  try {
    const admin = await Admin.findByPk(req.user.id, {
      attributes: { exclude: ['password', 'verificationToken', 'resetPasswordToken'] },
      include: [{
        model: Company,
        as: 'company'
      }]
    });

    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }

    res.json({ success: true, user: admin });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get profile', error: error.message });
  }
};

// Get Employee Profile
const getEmployeeProfile = async (req, res) => {
  try {
    const employee = await Employee.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Company,
          as: 'company'
        },
        {
          model: db.Department,
          as: 'department'
        },
        {
          model: Employee,
          as: 'manager',
          attributes: ['id', 'firstName', 'lastName', 'email', 'position']
        }
      ]
    });

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    res.json({ success: true, user: employee });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get profile', error: error.message });
  }
};

// Logout (optional - mainly clears server-side sessions if needed)
const logout = async (req, res) => {
  try {
    // If you implement token blacklisting, add it here
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Logout failed', error: error.message });
  }
};

module.exports = {
  adminLogin,
  employeeLogin,
  getAdminProfile,
  getEmployeeProfile,
  logout
};
