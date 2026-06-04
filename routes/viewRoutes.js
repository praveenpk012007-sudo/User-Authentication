// ============================================================
// routes/viewRoutes.js
// Web page routes that render EJS views
// ============================================================

const express = require('express');
const router = express.Router();

const { protect, optionalAuth } = require('../middleware/auth');
const { isAdmin } = require('../middleware/role');
const { 
  validateProfileUpdate, 
  validatePasswordChange, 
  validateResetPassword,
  validateLogin,
  validateRegister
} = require('../middleware/validation');
const upload = require('../middleware/upload');

const {
  getDashboard,
  getProfile,
  updateProfile,
  changePassword,
  getAllUsers,
  deleteUser,
  changeRole,
  deactivateAccount,
} = require('../controllers/userController');

const { logout, forgotPassword, resetPassword, login, register } = require('../controllers/authController');

// ============================================================
// Public Pages
// ============================================================

// @route   GET /
router.get('/', optionalAuth, (req, res) => {
  res.render('index', {
    title: 'AuthSystem - Secure Authentication Platform',
    success: req.flash('success'),
    error: req.flash('error'),
  });
});

// @route   GET /login
router.get('/login', optionalAuth, (req, res) => {
  if (req.user) return res.redirect('/dashboard');
  res.render('login', {
    title: 'Login',
    success: req.flash('success'),
    error: req.flash('error'),
  });
});

// @route   POST /login
router.post('/login', validateLogin, login);

// @route   GET /register
router.get('/register', optionalAuth, (req, res) => {
  if (req.user) return res.redirect('/dashboard');
  res.render('register', {
    title: 'Create Account',
    success: req.flash('success'),
    error: req.flash('error'),
  });
});

// @route   POST /register
router.post('/register', validateRegister, register);

// @route   GET /forgot-password
router.get('/forgot-password', (req, res) => {
  res.render('forgot-password', {
    title: 'Forgot Password',
    success: req.flash('success'),
    error: req.flash('error'),
    user: null,
  });
});

// @route   POST /forgot-password
router.post('/forgot-password', forgotPassword);

// @route   GET /reset-password/:token
router.get('/reset-password/:token', (req, res) => {
  res.render('reset-password', {
    title: 'Reset Password',
    token: req.params.token,
    success: req.flash('success'),
    error: req.flash('error'),
    user: null,
  });
});

// @route   POST /reset-password/:token
router.post('/reset-password/:token', validateResetPassword, resetPassword);

// ============================================================
// Protected Pages (require login)
// ============================================================

// @route   GET /dashboard
router.get('/dashboard', protect, getDashboard);

// @route   GET /profile
router.get('/profile', protect, getProfile);

// @route   POST /profile/update
router.post('/profile/update', protect, upload.single('profileImageFile'), validateProfileUpdate, updateProfile);

// @route   POST /profile/change-password
router.post('/profile/change-password', protect, validatePasswordChange, changePassword);

// @route   POST /profile/deactivate
router.post('/profile/deactivate', protect, deactivateAccount);

// @route   POST /logout
router.post('/logout', protect, logout);

// ============================================================
// Admin Pages (require admin role)
// ============================================================

// @route   GET /admin
router.get('/admin', protect, isAdmin, getAllUsers);

// @route   POST /admin/users/:id/delete
router.post('/admin/users/:id/delete', protect, isAdmin, deleteUser);

// @route   POST /admin/users/:id/role
router.post('/admin/users/:id/role', protect, isAdmin, changeRole);

module.exports = router;
