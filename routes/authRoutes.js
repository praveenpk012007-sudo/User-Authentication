// ============================================================
// routes/authRoutes.js
// Authentication API and web routes
// ============================================================

const express = require('express');
const router = express.Router();

const {
  register,
  login,
  logout,
  forgotPassword,
  resetPassword,
  verifyEmail,
} = require('../controllers/authController');

const {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateResetPassword,
} = require('../middleware/validation');

const { protect } = require('../middleware/auth');

// ============================================================
// API Auth Routes
// ============================================================

// @route   POST /api/auth/register
router.post('/register', validateRegister, register);

// @route   POST /api/auth/login
router.post('/login', validateLogin, login);

// @route   POST /api/auth/logout
router.post('/logout', protect, logout);

// @route   POST /api/auth/forgot-password
router.post('/forgot-password', validateForgotPassword, forgotPassword);

// @route   PUT /api/auth/reset-password/:token
router.put('/reset-password/:token', validateResetPassword, resetPassword);

// @route   GET /api/auth/verify-email/:token
router.get('/verify-email/:token', verifyEmail);

module.exports = router;
