// ============================================================
// middleware/auth.js
// JWT Authentication Middleware - verifies token from cookie
// ============================================================

const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protect routes - verify JWT token
 * Reads token from HTTP-only cookie or Authorization header
 */
const protect = async (req, res, next) => {
  let token;

  // Check for token in cookies (primary method)
  if (req.cookies.authToken) {
    token = req.cookies.authToken;
  }
  // Fallback: check Authorization header (for API clients)
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // No token found
  if (!token) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No authentication token provided.',
      });
    }
    req.flash('error', 'Please log in to access this page');
    return res.redirect('/login');
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch user from DB (ensures user still exists and is active)
    const user = await User.findById(decoded.id).select('-passwordHash');

    if (!user) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({
          success: false,
          message: 'Token invalid. User no longer exists.',
        });
      }
      req.flash('error', 'Session invalid. Please log in again.');
      return res.redirect('/login');
    }

    if (!user.isActive) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({
          success: false,
          message: 'Account has been deactivated.',
        });
      }
      req.flash('error', 'Your account has been deactivated. Contact support.');
      return res.redirect('/login');
    }

    // Attach user to request object
    req.user = user;
    res.locals.user = user; // Make available in EJS templates
    next();

  } catch (error) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({
        success: false,
        message: 'Token invalid or expired.',
      });
    }
    req.flash('error', 'Session expired. Please log in again.');
    return res.redirect('/login');
  }
};

/**
 * Optional auth - populates req.user if token exists, but doesn't block
 * Used for pages accessible to both guests and logged-in users
 */
const optionalAuth = async (req, res, next) => {
  let token;

  if (req.cookies.authToken) {
    token = req.cookies.authToken;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    res.locals.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-passwordHash');
    req.user = user || null;
    res.locals.user = user || null;
  } catch (error) {
    req.user = null;
    res.locals.user = null;
  }

  next();
};

module.exports = { protect, optionalAuth };
