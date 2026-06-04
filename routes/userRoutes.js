// ============================================================
// routes/userRoutes.js
// User management API routes with auth & role guards
// ============================================================

const express = require('express');
const router = express.Router();

const {
  getProfile,
  updateProfile,
  changePassword,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  changeRole,
  deactivateAccount,
} = require('../controllers/userController');

const { protect } = require('../middleware/auth');
const { isAdmin, isOwnerOrAdmin } = require('../middleware/role');
const { validateProfileUpdate, validatePasswordChange } = require('../middleware/validation');
const upload = require('../middleware/upload');

// ============================================================
// Profile Routes (authenticated user)
// ============================================================

// @route   GET /api/profile
router.get('/profile', protect, getProfile);

// @route   PUT /api/profile
router.put('/profile', protect, upload.single('profileImageFile'), validateProfileUpdate, updateProfile);

// ============================================================
// User Routes (Admin only)
// ============================================================

// @route   GET /api/users
router.get('/users', protect, isAdmin, getAllUsers);

// @route   GET /api/users/:id
router.get('/users/:id', protect, isAdmin, getUserById);

// @route   PUT /api/users/:id
router.put('/users/:id', protect, isOwnerOrAdmin, upload.single('profileImageFile'), updateUser);

// @route   DELETE /api/users/:id
router.delete('/users/:id', protect, isAdmin, deleteUser);

// @route   PUT /api/users/:id/role
router.put('/users/:id/role', protect, isAdmin, changeRole);

module.exports = router;
