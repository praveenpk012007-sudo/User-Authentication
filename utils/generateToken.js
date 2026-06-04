// ============================================================
// utils/generateToken.js
// JWT Token generation and verification utilities
// ============================================================

const jwt = require('jsonwebtoken');

/**
 * Generate a JWT token and set it as an HTTP-only cookie
 * @param {Object} res - Express response object
 * @param {string} userId - The user's MongoDB _id
 * @param {string} role - The user's role
 * @returns {string} The generated JWT token
 */
const sendTokenResponse = (res, userId, role) => {
  // Create JWT payload
  const payload = {
    id: userId,
    role: role,
  };

  // Sign the token
  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

  // Cookie options
  const cookieOptions = {
    expires: new Date(
      Date.now() + (parseInt(process.env.JWT_COOKIE_EXPIRE) || 7) * 24 * 60 * 60 * 1000
    ),
    httpOnly: true, // Prevent client-side JS access
    sameSite: 'strict', // CSRF protection
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
  };

  // Set cookie
  res.cookie('authToken', token, cookieOptions);

  return token;
};

/**
 * Verify a JWT token
 * @param {string} token - JWT token string
 * @returns {Object} Decoded payload
 */
const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

/**
 * Generate a plain JWT token (without setting cookie)
 * @param {string} userId - User ID
 * @param {string} role - User role
 * @returns {string} JWT token
 */
const generateToken = (userId, role) => {
  return jwt.sign(
    { id: userId, role: role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

/**
 * Clear the auth cookie (logout)
 * @param {Object} res - Express response object
 */
const clearToken = (res) => {
  res.cookie('authToken', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
    sameSite: 'strict',
  });
};

module.exports = { sendTokenResponse, verifyToken, generateToken, clearToken };
