// ============================================================
// controllers/authController.js
// Authentication: Register, Login, Logout, Password Reset,
// Email Verification
// ============================================================

const crypto = require('crypto');
const User = require('../models/User');
const { sendTokenResponse, clearToken } = require('../utils/generateToken');
const { sendEmail, emailVerificationTemplate, passwordResetTemplate } = require('../utils/sendEmail');
const { AppError } = require('../middleware/errorHandler');

// ============================================================
// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
// ============================================================
exports.register = async (req, res, next) => {
  try {
    const { fullName, username, email, phone, password, role, profileImage } = req.body;

    // Check for duplicate username
    const existingUsername = await User.findOne({ username: username.toLowerCase() });
    if (existingUsername) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(409).json({ success: false, message: 'Username is already taken.' });
      }
      req.flash('error', 'Username is already taken. Please choose another.');
      return res.redirect('/register');
    }

    // Check for duplicate email
    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(409).json({ success: false, message: 'Email is already registered.' });
      }
      req.flash('error', 'Email is already registered. Please log in or use another email.');
      return res.redirect('/register');
    }

    // Create user (password will be hashed by pre-save hook)
    const user = await User.create({
      fullName,
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      phone,
      passwordHash: password, // pre-save hook hashes this
      role: role || 'user',
      profileImage: profileImage || 'default-avatar.png',
    });

    // Generate email verification token
    const verificationToken = user.generateEmailVerificationToken();
    await user.save({ validateBeforeSave: false });

    // Send verification email (non-blocking)
    try {
      const verificationUrl = `${process.env.CLIENT_URL}/api/auth/verify-email/${verificationToken}`;
      await sendEmail({
        to: user.email,
        subject: 'Verify Your Email - AuthSystem',
        html: emailVerificationTemplate(user.fullName, verificationUrl),
      });
    } catch (emailError) {
      console.warn('⚠️  Email sending failed (non-blocking):', emailError.message);
    }

    if (req.originalUrl.startsWith('/api/')) {
      // Issue JWT for API clients
      const token = sendTokenResponse(res, user._id, user.role);
      return res.status(201).json({
        success: true,
        message: 'Registration successful! Please check your email to verify your account.',
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          username: user.username,
          email: user.email,
          role: user.role,
        },
      });
    }

    // Web: set cookie and redirect to dashboard
    sendTokenResponse(res, user._id, user.role);
    req.flash('success', `Welcome, ${user.fullName}! Please verify your email to unlock all features.`);
    res.redirect('/dashboard');

  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
// ============================================================
exports.login = async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;

    // Find user and include password hash
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

    if (!user) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }
      req.flash('error', 'Invalid email or password.');
      return res.redirect('/login');
    }

    // Verify password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }
      req.flash('error', 'Invalid email or password.');
      return res.redirect('/login');
    }

    // Check if account is active
    if (!user.isActive) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(403).json({ success: false, message: 'Account has been deactivated.' });
      }
      req.flash('error', 'Your account has been deactivated. Please contact support.');
      return res.redirect('/login');
    }

    // Update last login timestamp
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    if (req.originalUrl.startsWith('/api/')) {
      const token = sendTokenResponse(res, user._id, user.role);
      return res.status(200).json({
        success: true,
        message: 'Login successful.',
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          username: user.username,
          email: user.email,
          role: user.role,
          lastLogin: user.lastLogin,
        },
      });
    }

    // Adjust cookie expiry for "Remember Me"
    const expireDays = rememberMe ? 30 : 1;
    res.cookie('authToken', require('../utils/generateToken').generateToken(user._id, user.role), {
      expires: new Date(Date.now() + expireDays * 24 * 60 * 60 * 1000),
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
    });

    req.flash('success', `Welcome back, ${user.fullName}!`);
    res.redirect('/dashboard');

  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
// ============================================================
exports.logout = async (req, res, next) => {
  try {
    clearToken(res);

    if (req.originalUrl.startsWith('/api/')) {
      return res.status(200).json({ success: true, message: 'Logged out successfully.' });
    }

    req.flash('success', 'You have been logged out successfully.');
    res.redirect('/login');
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Forgot password - send reset email
// @route   POST /api/auth/forgot-password
// @access  Public
// ============================================================
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });

    // Always respond with success to prevent email enumeration
    const successMessage = 'If an account with that email exists, a password reset link has been sent.';

    if (!user) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(200).json({ success: true, message: successMessage });
      }
      req.flash('success', successMessage);
      return res.redirect('/forgot-password');
    }

    // Generate reset token
    const resetToken = user.generatePasswordResetToken();
    await user.save({ validateBeforeSave: false });

    // Send reset email
    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

    try {
      await sendEmail({
        to: user.email,
        subject: 'Password Reset Request - AuthSystem',
        html: passwordResetTemplate(user.fullName, resetUrl),
      });
    } catch (emailError) {
      // Clear reset token if email failed
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return next(new AppError('Failed to send reset email. Please try again.', 500));
    }

    if (req.originalUrl.startsWith('/api/')) {
      return res.status(200).json({ success: true, message: successMessage });
    }

    req.flash('success', successMessage);
    res.redirect('/forgot-password');
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Reset password using token
// @route   PUT /api/auth/reset-password/:token
// @access  Public
// ============================================================
exports.resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    // Hash the provided token to compare with stored hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
      }
      req.flash('error', 'Reset link is invalid or has expired.');
      return res.redirect('/forgot-password');
    }

    // Update password (pre-save hook handles hashing)
    user.passwordHash = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    if (req.originalUrl.startsWith('/api/')) {
      const jwtToken = sendTokenResponse(res, user._id, user.role);
      return res.status(200).json({
        success: true,
        message: 'Password reset successful.',
        token: jwtToken,
      });
    }

    sendTokenResponse(res, user._id, user.role);
    req.flash('success', 'Password reset successful! You are now logged in.');
    res.redirect('/dashboard');
  } catch (error) {
    next(error);
  }
};

// ============================================================
// @desc    Verify email address
// @route   GET /api/auth/verify-email/:token
// @access  Public
// ============================================================
exports.verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpire: { $gt: Date.now() },
    });

    if (!user) {
      if (req.accepts('html') && !req.xhr) {
        req.flash('error', 'Email verification link is invalid or expired. Please request a new one.');
        return res.redirect('/login');
      }
      return res.status(400).json({
        success: false,
        message: 'Email verification link is invalid or has expired.',
      });
    }

    user.isVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpire = undefined;
    await user.save({ validateBeforeSave: false });

    if (req.accepts('html') && !req.xhr) {
      req.flash('success', '✅ Email verified successfully! Your account is fully activated.');
      return res.redirect('/dashboard');
    }

    return res.status(200).json({ success: true, message: 'Email verified successfully.' });
  } catch (error) {
    next(error);
  }
};
