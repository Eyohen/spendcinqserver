// controller/employeeController.js
const db = require('../models');
const { Employee, Department, Company, Transaction, Reimbursement } = db;
const { Op } = require('sequelize');
const crypto = require('crypto');

// Get all employees for a company
const getEmployees = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { search, department, status } = req.query;

    const where = { companyId };

    // Apply filters
    if (search) {
      where[Op.or] = [
        { firstName: { [Op.iLike]: `%${search}%` } },
        { lastName: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
        { employeeId: { [Op.iLike]: `%${search}%` } }
      ];
    }

    if (department) {
      where.departmentId = department;
    }

    if (status !== undefined) {
      where.isActive = status === 'active';
    }

    const employees = await Employee.findAll({
      where,
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Department,
          as: 'department',
          attributes: ['id', 'name']
        },
        {
          model: Employee,
          as: 'manager',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    // Calculate financial stats for each employee
    const employeesWithStats = await Promise.all(employees.map(async (employee) => {
      const transactions = await Transaction.findAll({
        where: { employeeId: employee.id }
      });

      const totalExpenses = transactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
      const monthlyExpenses = transactions
        .filter(t => new Date(t.transactionDate).getMonth() === new Date().getMonth())
        .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

      const reimbursements = await Reimbursement.findAll({
        where: { employeeId: employee.id }
      });

      const totalReimbursed = reimbursements
        .filter(r => r.status === 'completed')
        .reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);

      return {
        ...employee.toJSON(),
        stats: {
          totalExpenses,
          monthlyExpenses,
          transactionCount: transactions.length,
          averageTransaction: transactions.length > 0 ? totalExpenses / transactions.length : 0,
          totalReimbursed
        }
      };
    }));

    res.json({ success: true, employees: employeesWithStats });
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ success: false, message: 'Failed to get employees', error: error.message });
  }
};

// Get single employee
const getEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const employee = await Employee.findByPk(id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Department,
          as: 'department'
        },
        {
          model: Employee,
          as: 'manager',
          attributes: ['id', 'firstName', 'lastName', 'email', 'position']
        },
        {
          model: Company,
          as: 'company'
        }
      ]
    });

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    res.json({ success: true, employee });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get employee', error: error.message });
  }
};

// Create new employee
const createEmployee = async (req, res) => {
  try {
    const {
      companyId,
      departmentId,
      managerId,
      firstName,
      lastName,
      email,
      phone,
      position,
      location,
      hireDate,
      salary,
      monthlySpendingLimit,
      approvalLimit,
      reimbursementMethod,
      bankName,
      accountNumber,
      accountName
    } = req.body;

    // Check if email already exists
    const existingEmployee = await Employee.findOne({ where: { email } });
    if (existingEmployee) {
      return res.status(400).json({ success: false, message: 'Employee with this email already exists' });
    }

    // Generate unique employee ID
    const employeeIdPrefix = 'EMP';
    const randomString = crypto.randomBytes(4).toString('hex').toUpperCase();
    const generatedEmployeeId = `${employeeIdPrefix}${randomString}`;

    // Default password (should be changed on first login)
    const defaultPassword = 'spendcinq123';

    const employee = await Employee.create({
      companyId,
      departmentId,
      managerId,
      employeeId: generatedEmployeeId,
      firstName,
      lastName,
      email,
      password: defaultPassword,
      phone,
      position,
      location,
      hireDate,
      salary,
      monthlySpendingLimit: monthlySpendingLimit || 0,
      approvalLimit: approvalLimit || 0,
      reimbursementMethod: reimbursementMethod || 'Direct Deposit',
      bankName,
      accountNumber,
      accountName,
      isActive: true
    });

    res.status(201).json({
      success: true,
      message: 'Employee created successfully',
      employee: {
        id: employee.id,
        employeeId: employee.employeeId,
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        defaultPassword
      }
    });
  } catch (error) {
    console.error('Create employee error:', error);
    res.status(500).json({ success: false, message: 'Failed to create employee', error: error.message });
  }
};

// Update employee
const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const employee = await Employee.findByPk(id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    // Don't allow password or employeeId to be updated via this endpoint
    delete updateData.password;
    delete updateData.employeeId;

    await employee.update(updateData);

    res.json({
      success: true,
      message: 'Employee updated successfully',
      employee: await Employee.findByPk(id, {
        attributes: { exclude: ['password'] },
        include: [
          {
            model: Department,
            as: 'department'
          }
        ]
      })
    });
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({ success: false, message: 'Failed to update employee', error: error.message });
  }
};

// Delete (deactivate) employee
const deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const employee = await Employee.findByPk(id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    await employee.update({ isActive: false });

    res.json({ success: true, message: 'Employee deactivated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete employee', error: error.message });
  }
};

// Activate employee
const activateEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const employee = await Employee.findByPk(id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    await employee.update({ isActive: true });

    res.json({ success: true, message: 'Employee activated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to activate employee', error: error.message });
  }
};

// Get all departments for a company
const getDepartments = async (req, res) => {
  try {
    const { companyId } = req.params;

    const departments = await Department.findAll({
      where: { companyId, isActive: true },
      attributes: ['id', 'name', 'description'],
      order: [['name', 'ASC']]
    });

    res.json({ success: true, departments });
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch departments', error: error.message });
  }
};

// Create a new department
const createDepartment = async (req, res) => {
  try {
    const { companyId, name, description, monthlyBudget } = req.body;

    if (!companyId || !name) {
      return res.status(400).json({ success: false, message: 'Company ID and department name are required' });
    }

    const department = await Department.create({
      companyId,
      name,
      description: description || null,
      monthlyBudget: monthlyBudget || 0,
      isActive: true
    });

    res.status(201).json({ success: true, department });
  } catch (error) {
    console.error('Error creating department:', error);
    res.status(500).json({ success: false, message: 'Failed to create department', error: error.message });
  }
};

module.exports = {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  activateEmployee,
  getDepartments,
  createDepartment
};
