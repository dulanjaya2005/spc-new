const { body, validationResult } = require('express-validator');

// Common validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }
  return res.status(400).json({ errors: errors.array() });
};

// Auth Validations
const validateRegister = [
  body('firstName').notEmpty().withMessage('First name is required'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('phoneNumber').notEmpty().withMessage('Phone number is required'),
  body('role').isIn(['admin', 'manager', 'cashier', 'operator']).withMessage('Invalid role specified'),
  validate
];

const validateLogin = [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
  validate
];

// Inventory Validations
const validateInventoryItem = [
  body('code').notEmpty().withMessage('Item code is required'),
  body('name').notEmpty().withMessage('Item name is required'),
  body('costPrice').isNumeric().withMessage('Cost price must be a number'),
  body('unitPrice').isNumeric().withMessage('Unit price must be a number'),
  body('initialQty').isNumeric().withMessage('Initial quantity must be a number'),
  validate
];

module.exports = {
  validateRegister,
  validateLogin,
  validateInventoryItem
};
