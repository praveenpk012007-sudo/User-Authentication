// ============================================================
// middleware/validation.js
// Input validation middleware using express-validator
// ============================================================

const { body, validationResult } = require('express-validator');

// ============================================================
// Password strength regex
// ============================================================
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()\-_+=\[\]{}|;:'",.<>\/\\`~])[A-Za-z\d@$!%*?&#^()\-_+=\[\]{}|;:'",.<>\/\\`~]{8,}$/;

// ============================================================
// Extract and return validation errors
// ============================================================
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((e) => e.msg);

    if (req.originalUrl.startsWith('/api/')) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errorMessages,
      });
    }

    // For web routes, flash errors and redirect back
    req.flash('error', errorMessages[0]);
    return res.redirect('back');
  }

  next();
};

// ============================================================
// Register Validation Rules
// ============================================================
const validateRegister = [
  body('fullName')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters'),

  body('username')
    .trim()
    .notEmpty().withMessage('Username is required')
    .isLength({ min: 3, max: 30 }).withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscores')
    .toLowerCase(),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),

  body('phone')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[\+]?[0-9\s\-\(\)\.]{7,20}$/)
    .withMessage('Please enter a valid phone number'),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(passwordRegex)
    .withMessage('Password must contain at least one uppercase, one lowercase, one number, and one special character'),

  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your password')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),

  body('role')
    .optional()
    .isIn(['user', 'admin']).withMessage('Invalid role selected'),

  handleValidationErrors,
];

// ============================================================
// Login Validation Rules
// ============================================================
const validateLogin = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required'),

  handleValidationErrors,
];

// ============================================================
// Profile Update Validation Rules
// ============================================================
const validateProfileUpdate = [
  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters'),

  body('phone')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[\+]?[0-9\s\-\(\)\.]{7,20}$/)
    .withMessage('Please enter a valid phone number'),

  body('profileImage')
    .optional({ checkFalsy: true })
    .trim()
    .isURL().withMessage('Please enter a valid URL for profile image'),

  handleValidationErrors,
];

// ============================================================
// Password Change Validation
// ============================================================
const validatePasswordChange = [
  body('currentPassword')
    .notEmpty().withMessage('Current password is required'),

  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
    .matches(passwordRegex)
    .withMessage('New password must contain at least one uppercase, one lowercase, one number, and one special character'),

  body('confirmNewPassword')
    .notEmpty().withMessage('Please confirm your new password')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('New passwords do not match');
      }
      return true;
    }),

  handleValidationErrors,
];

// ============================================================
// Forgot Password Validation
// ============================================================
const validateForgotPassword = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),

  handleValidationErrors,
];

// ============================================================
// Reset Password Validation
// ============================================================
const validateResetPassword = [
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(passwordRegex)
    .withMessage('Password must contain at least one uppercase, one lowercase, one number, and one special character'),

  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your password')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),

  handleValidationErrors,
];

module.exports = {
  validateRegister,
  validateLogin,
  validateProfileUpdate,
  validatePasswordChange,
  validateForgotPassword,
  validateResetPassword,
};
