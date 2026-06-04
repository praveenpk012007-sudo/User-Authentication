// ============================================================
// models/User.js
// Mongoose User Schema with validation and pre-save hooks
// ============================================================

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const userSchema = new mongoose.Schema(
  {
    // Basic Information
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },

    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        'Please enter a valid email address',
      ],
    },

    phone: {
      type: String,
      trim: true,
      match: [/^[\+]?[0-9\s\-\(\)\.]{7,20}$/, 'Please enter a valid phone number'],
    },

    // Security
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false, // Don't return password in queries by default
    },

    // Profile
    profileImage: {
      type: String,
      default: 'default-avatar.png',
    },

    // Role-Based Access Control
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },

    // Account Status
    isActive: {
      type: Boolean,
      default: true,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    // Email Verification
    emailVerificationToken: String,
    emailVerificationExpire: Date,

    // Password Reset
    resetPasswordToken: String,
    resetPasswordExpire: Date,

    // Timestamps
    lastLogin: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ============================================================
// Indexes for performance
// ============================================================
userSchema.index({ role: 1 });

// ============================================================
// Virtual: formatted registration date
// ============================================================
userSchema.virtual('formattedCreatedAt').get(function () {
  return this.createdAt
    ? this.createdAt.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'N/A';
});

// ============================================================
// Pre-save Hook: Hash password before saving
// ============================================================
userSchema.pre('save', async function (next) {
  // Only hash if password was modified
  if (!this.isModified('passwordHash')) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// ============================================================
// Instance Method: Compare entered password with hash
// ============================================================
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.passwordHash);
};

// ============================================================
// Instance Method: Generate Email Verification Token
// ============================================================
userSchema.methods.generateEmailVerificationToken = function () {
  // Generate a raw token
  const token = crypto.randomBytes(32).toString('hex');

  // Hash and store the token
  this.emailVerificationToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  // Set expiration: 24 hours
  this.emailVerificationExpire = Date.now() + 24 * 60 * 60 * 1000;

  return token; // Return unhashed token (sent via email)
};

// ============================================================
// Instance Method: Generate Password Reset Token
// ============================================================
userSchema.methods.generatePasswordResetToken = function () {
  const token = crypto.randomBytes(32).toString('hex');

  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  // Set expiration: 1 hour
  this.resetPasswordExpire = Date.now() + 60 * 60 * 1000;

  return token;
};

module.exports = mongoose.model('User', userSchema);
