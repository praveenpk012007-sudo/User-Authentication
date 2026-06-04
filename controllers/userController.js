// ============================================================
// controllers/userController.js
// User management: profile, dashboard, admin operations
// ============================================================

const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');
const path = require('path');

// ============================================================
// @desc    Get current user's profile
// @route   GET /api/profile | GET /profile
// @access  Private
// ============================================================
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) return next(new AppError('User not found.', 404));

    if (req.originalUrl.startsWith('/api/')) {
      return res.status(200).json({ success: true, user });
    }

    res.render('profile', {
      title: 'My Profile',
      user,
      success: req.flash('success'),
      error: req.flash('error'),
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Update current user's profile
// @route   PUT /api/profile | POST /profile/update
// @access  Private
// ============================================================
exports.updateProfile = async (req, res, next) => {
  try {
    const { fullName, phone, profileImage } = req.body;

    // Build update object (only allowed fields)
    const updateData = {};
    if (fullName) updateData.fullName = fullName;
    if (phone !== undefined) updateData.phone = phone;

    // Handle file upload (Multer)
    if (req.file) {
      updateData.profileImage = req.file.filename;
    } else if (profileImage) {
      updateData.profileImage = profileImage;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (req.originalUrl.startsWith('/api/')) {
      return res.status(200).json({
        success: true,
        message: 'Profile updated successfully.',
        user,
      });
    }

    req.flash('success', 'Profile updated successfully!');
    res.redirect('/profile');
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Change password
// @route   POST /profile/change-password
// @access  Private
// ============================================================
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const user = await User.findById(req.user._id).select('+passwordHash');

    // Verify current password
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      req.flash('error', 'Current password is incorrect.');
      return res.redirect('/profile');
    }

    // Update password (pre-save hook handles hashing)
    user.passwordHash = newPassword;
    await user.save();

    if (req.originalUrl.startsWith('/api/')) {
      return res.status(200).json({ success: true, message: 'Password changed successfully.' });
    }

    req.flash('success', 'Password changed successfully!');
    res.redirect('/profile');
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    User dashboard
// @route   GET /dashboard
// @access  Private
// ============================================================
exports.getDashboard = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) return next(new AppError('User not found.', 404));

    res.render('dashboard', {
      title: 'Dashboard',
      user,
      success: req.flash('success'),
      error: req.flash('error'),
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Get all users (Admin)
// @route   GET /api/users | GET /admin
// @access  Admin
// ============================================================
exports.getAllUsers = async (req, res, next) => {
  try {
    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Filtering
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
    if (req.query.search) {
      filter.$or = [
        { fullName: { $regex: req.query.search, $options: 'i' } },
        { username: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [users, totalUsers] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    // Stats for admin dashboard
    const [totalAdmins, totalActive, recentUsers] = await Promise.all([
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ isActive: true }),
      User.find().sort({ createdAt: -1 }).limit(5),
    ]);

    if (req.originalUrl.startsWith('/api/')) {
      return res.status(200).json({
        success: true,
        count: users.length,
        total: totalUsers,
        pagination: {
          page,
          limit,
          totalPages: Math.ceil(totalUsers / limit),
        },
        users,
      });
    }

    res.render('admin', {
      title: 'Admin Dashboard',
      users,
      recentUsers,
      stats: {
        totalUsers,
        totalAdmins,
        totalActive,
        totalRegular: totalUsers - totalAdmins,
      },
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(totalUsers / limit),
        total: totalUsers,
      },
      query: req.query,
      adminUser: req.user,
      success: req.flash('success'),
      error: req.flash('error'),
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Get user by ID (Admin)
// @route   GET /api/users/:id
// @access  Admin
// ============================================================
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Update user by ID (Admin or Owner)
// @route   PUT /api/users/:id
// @access  Admin or Owner
// ============================================================
exports.updateUser = async (req, res, next) => {
  try {
    const { fullName, phone, profileImage, role, isActive } = req.body;

    const updateData = {};
    if (fullName) updateData.fullName = fullName;
    if (phone !== undefined) updateData.phone = phone;
    if (profileImage) updateData.profileImage = profileImage;

    // Only admins can change role and isActive
    if (req.user.role === 'admin') {
      if (role) updateData.role = role;
      if (isActive !== undefined) updateData.isActive = isActive;
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (req.originalUrl.startsWith('/api/')) {
      return res.status(200).json({
        success: true,
        message: 'User updated successfully.',
        user,
      });
    }

    req.flash('success', `User ${user.fullName} updated successfully.`);
    res.redirect('/admin');
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Delete user by ID (Admin)
// @route   DELETE /api/users/:id
// @access  Admin
// ============================================================
exports.deleteUser = async (req, res, next) => {
  try {
    // Prevent admin from deleting themselves
    if (req.params.id === req.user._id.toString()) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
      }
      req.flash('error', 'You cannot delete your own account.');
      return res.redirect('/admin');
    }

    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }
      req.flash('error', 'User not found.');
      return res.redirect('/admin');
    }

    if (req.originalUrl.startsWith('/api/')) {
      return res.status(200).json({ success: true, message: 'User deleted successfully.' });
    }

    req.flash('success', `User ${user.fullName} has been deleted.`);
    res.redirect('/admin');
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Change user role (Admin)
// @route   PUT /api/users/:id/role
// @access  Admin
// ============================================================
exports.changeRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role. Must be "user" or "admin".' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (req.originalUrl.startsWith('/api/')) {
      return res.status(200).json({
        success: true,
        message: `User role changed to ${role}.`,
        user,
      });
    }

    req.flash('success', `${user.fullName}'s role changed to ${role}.`);
    res.redirect('/admin');
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Deactivate own account
// @route   POST /profile/deactivate
// @access  Private
// ============================================================
exports.deactivateAccount = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { isActive: false });

    // Clear auth cookie
    require('../utils/generateToken').clearToken(res);

    req.flash('success', 'Your account has been deactivated.');
    res.redirect('/login');
  } catch (error) {
    next(error);
  }
};
