// ============================================================
// middleware/role.js
// Role-Based Access Control (RBAC) Middleware
// ============================================================

/**
 * Restrict access to specific roles
 * Usage: authorize('admin') or authorize('admin', 'user')
 * @param {...string} roles - Allowed roles
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required.',
        });
      }
      req.flash('error', 'Please log in to continue.');
      return res.redirect('/login');
    }

    if (!roles.includes(req.user.role)) {
      if (req.originalUrl.startsWith('/api/')) {
        return res.status(403).json({
          success: false,
          message: `Access denied. Required role: ${roles.join(' or ')}. Your role: ${req.user.role}`,
        });
      }
      req.flash('error', 'You do not have permission to access this page.');
      return res.redirect('/dashboard');
    }

    next();
  };
};

/**
 * Admin-only shorthand
 */
const isAdmin = authorize('admin');

/**
 * Allow access if user is the owner of resource OR an admin
 * Expects req.params.id to be the resource owner's ID
 */
const isOwnerOrAdmin = (req, res, next) => {
  if (!req.user) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    return res.redirect('/login');
  }

  const isOwner = req.user._id.toString() === req.params.id;
  const isAdminUser = req.user.role === 'admin';

  if (!isOwner && !isAdminUser) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only modify your own resources.',
      });
    }
    req.flash('error', 'Access denied. You can only manage your own account.');
    return res.redirect('/dashboard');
  }

  next();
};

module.exports = { authorize, isAdmin, isOwnerOrAdmin };
