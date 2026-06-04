// ============================================================
// server.js
// Main Express application entry point
// ============================================================

require('dotenv').config();
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const flash = require('connect-flash');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');
const cors = require('cors');

const connectDB = require('./config/database');
const { globalErrorHandler, notFound } = require('./middleware/errorHandler');

// ============================================================
// Connect to Database
// ============================================================
connectDB();

// ============================================================
// Initialize Express App
// ============================================================
const app = express();

// ============================================================
// Security Middleware
// ============================================================

// Helmet - sets various HTTP security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          'https://cdn.jsdelivr.net',
        ],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          'https://cdn.jsdelivr.net',
          'https://fonts.googleapis.com',
        ],
        fontSrc: [
          "'self'",
          'https://fonts.gstatic.com',
          'https://cdn.jsdelivr.net',
        ],
        imgSrc: ["'self'", 'data:', 'https:', 'http:'],
        connectSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// CORS (useful for API clients)
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5000',
  credentials: true,
}));

// Global Rate Limiter (100 requests per 15 minutes)
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, message: 'Too many requests. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(globalLimiter);

// Auth Rate Limiter (10 login/register attempts per 15 minutes)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many authentication attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// MongoDB query injection sanitization
app.use(mongoSanitize());

// XSS input sanitization
try {
  const xss = require('xss-clean');
  app.use(xss());
} catch (e) {
  console.warn('xss-clean not loaded:', e.message);
}

// ============================================================
// Body Parsing Middleware
// ============================================================
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// ============================================================
// Session & Flash Messages
// ============================================================
app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback_session_secret_dev',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 1 day
    sameSite: 'strict',
  },
}));
app.use(flash());

// ============================================================
// HTTP Request Logger (Development only)
// ============================================================
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ============================================================
// Static Files
// ============================================================
app.use(express.static(path.join(__dirname, 'public')));

// Create uploads directory if it doesn't exist
const fs = require('fs');
const uploadsDir = path.join(__dirname, 'public', 'images', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ============================================================
// View Engine (EJS)
// ============================================================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ============================================================
// Make flash messages available to all views
// ============================================================
app.use((req, res, next) => {
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.user = null; // Will be overridden by auth middleware
  next();
});

// ============================================================
// Routes
// ============================================================

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api', require('./routes/userRoutes'));

// Web View Routes
app.use('/', require('./routes/viewRoutes'));

// ============================================================
// Error Handling
// ============================================================
app.use(notFound);
app.use(globalErrorHandler);

// ============================================================
// Start Server
// ============================================================
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log('\n====================================================');
  console.log(`🚀 AuthSystem Server Started`);
  console.log(`====================================================`);
  console.log(`🌍 Mode     : ${process.env.NODE_ENV || 'development'}`);
  console.log(`📡 Port     : ${PORT}`);
  console.log(`🔗 URL      : http://localhost:${PORT}`);
  console.log(`🗄️  Database : ${process.env.MONGO_URI}`);
  console.log(`====================================================\n`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`❌ Unhandled Rejection: ${err.message}`);
  server.close(() => process.exit(1));
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error(`❌ Uncaught Exception: ${err.message}`);
  process.exit(1);
});

// Graceful shutdown on SIGTERM
process.on('SIGTERM', () => {
  console.log('👋 SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed.');
    process.exit(0);
  });
});

module.exports = app;
