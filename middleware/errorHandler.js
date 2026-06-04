// ============================================================
// middleware/errorHandler.js
// Global error handling middleware
// ============================================================

/**
 * Custom Error class with status code support
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Handle Mongoose CastError (invalid ObjectId)
 */
const handleCastError = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return new AppError(message, 400);
};

/**
 * Handle Mongoose Duplicate Key Error
 */
const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  const message = `The ${field} "${value}" is already in use. Please use a different ${field}.`;
  return new AppError(message, 409);
};

/**
 * Handle Mongoose Validation Error
 */
const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map((e) => e.message);
  const message = `Validation failed: ${errors.join('. ')}`;
  return new AppError(message, 400);
};

/**
 * Handle JWT Errors
 */
const handleJWTError = () =>
  new AppError('Invalid authentication token. Please log in again.', 401);

const handleJWTExpiredError = () =>
  new AppError('Authentication token has expired. Please log in again.', 401);

/**
 * Send error response in development (full details)
 */
const sendErrorDev = (err, req, res) => {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(err.statusCode).json({
      success: false,
      status: err.status,
      message: err.message,
      stack: err.stack,
      error: err,
    });
  }

  res.status(err.statusCode).render('error', {
    title: `Error ${err.statusCode}`,
    statusCode: err.statusCode,
    message: err.message,
    stack: err.stack,
    user: req.user || null,
  });
};

/**
 * Send error response in production (minimal details)
 */
const sendErrorProd = (err, req, res) => {
  if (req.originalUrl.startsWith('/api/')) {
    if (err.isOperational) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    // Unknown/programming error - don't leak details
    console.error('💥 PRODUCTION ERROR:', err);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again later.',
    });
  }

  if (err.isOperational) {
    return res.status(err.statusCode).render('error', {
      title: `Error ${err.statusCode}`,
      statusCode: err.statusCode,
      message: err.message,
      stack: null,
      user: req.user || null,
    });
  }

  console.error('💥 PRODUCTION ERROR:', err);
  res.status(500).render('error', {
    title: 'Something went wrong',
    statusCode: 500,
    message: 'Something went wrong. Please try again later.',
    stack: null,
    user: req.user || null,
  });
};

/**
 * Global error handler middleware
 * Must be registered LAST in Express middleware chain
 */
const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Handle specific error types
  let error = { ...err, message: err.message };

  if (err.name === 'CastError') error = handleCastError(error);
  if (err.code === 11000) error = handleDuplicateKeyError(error);
  if (err.name === 'ValidationError') error = handleValidationError(error);
  if (err.name === 'JsonWebTokenError') error = handleJWTError();
  if (err.name === 'TokenExpiredError') error = handleJWTExpiredError();

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(error, req, res);
  } else {
    sendErrorProd(error, req, res);
  }
};

/**
 * 404 Not Found Handler
 */
const notFound = (req, res, next) => {
  next(new AppError(`Route '${req.originalUrl}' not found.`, 404));
};

module.exports = { globalErrorHandler, notFound, AppError };
