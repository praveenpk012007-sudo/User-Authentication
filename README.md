# 🔐 AuthSystem — Full-Stack User Authentication System

A production-ready, secure user management and authentication system built with **Node.js, Express.js, MongoDB, EJS, Bootstrap 5, JWT, and Bcrypt**.

---

## 🚀 Features

| Feature | Details |
|---|---|
| ✅ User Registration | Full name, username, email, phone, role, profile image |
| ✅ User Login | Email + password with Remember Me (1–30 day cookie) |
| ✅ JWT Authentication | HTTP-only cookies, Strict SameSite, Secure in production |
| ✅ Password Security | Bcrypt with 12 salt rounds |
| ✅ Role-Based Access Control | Admin vs. User roles |
| ✅ Admin Dashboard | User management table with search, pagination, role toggle |
| ✅ User Dashboard | Profile info, stats, quick actions |
| ✅ Forgot Password | Email with 1-hour reset token |
| ✅ Email Verification | 24-hour verification link |
| ✅ Profile Image Upload | Multer-based file upload (2MB limit) |
| ✅ Dark Mode | Persistent dark/light toggle |
| ✅ Rate Limiting | 10 auth attempts per 15 minutes |
| ✅ Helmet.js | Security headers (CSP, HSTS, etc.) |
| ✅ Input Sanitization | express-mongo-sanitize + xss-clean |
| ✅ Flash Messages | Session-based success/error feedback |
| ✅ Account Deactivation | Self-service with admin reactivation |

---

## 📦 Installation

### 1. Prerequisites

- [Node.js](https://nodejs.org) v18 or higher
- [MongoDB](https://www.mongodb.com) (local or Atlas)

### 2. Clone / Navigate to Project

```bash
cd "User Authentication"
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment

Edit the `.env` file:

```env
# Server
NODE_ENV=development
PORT=5000

# MongoDB (choose one)
MONGO_URI=mongodb://localhost:27017/auth_system
# MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/auth_system

# JWT
JWT_SECRET=your_super_secret_key_min_32_chars
JWT_EXPIRE=7d
JWT_COOKIE_EXPIRE=7

# Session
SESSION_SECRET=your_session_secret

# Email (for password reset & verification)
EMAIL_SERVICE=gmail
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_gmail_app_password
EMAIL_FROM=noreply@authsystem.com

# App URL
CLIENT_URL=http://localhost:5000
```

### 5. Seed Demo Data (Optional)

```bash
npm run seed
```

Creates demo accounts:
| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.com | Admin@1234 |
| User | user@demo.com | Demo@1234 |

### 6. Start the Server

```bash
# Development (auto-reload)
npm run dev

# Production
npm start
```

Open: **http://localhost:5000**

---

## 📁 Project Structure

```
User Authentication/
├── server.js              # Main Express app
├── package.json
├── .env                   # Environment variables
│
├── config/
│   └── database.js        # MongoDB connection
│
├── models/
│   └── User.js            # Mongoose User schema
│
├── controllers/
│   ├── authController.js  # Register, Login, Logout, Reset
│   └── userController.js  # Profile, Admin, Dashboard
│
├── middleware/
│   ├── auth.js            # JWT verification
│   ├── role.js            # RBAC guards
│   ├── validation.js      # Input validation
│   ├── errorHandler.js    # Global error handler
│   └── upload.js          # Multer file upload
│
├── routes/
│   ├── authRoutes.js      # /api/auth/*
│   ├── userRoutes.js      # /api/users/*, /api/profile
│   └── viewRoutes.js      # Web page routes
│
├── views/
│   ├── partials/
│   │   ├── header.ejs     # Shared navbar + flash
│   │   └── footer.ejs     # Shared footer
│   ├── index.ejs          # Landing page
│   ├── login.ejs          # Login page
│   ├── register.ejs       # Registration page
│   ├── dashboard.ejs      # User dashboard
│   ├── profile.ejs        # Profile edit
│   ├── admin.ejs          # Admin dashboard
│   ├── forgot-password.ejs
│   ├── reset-password.ejs
│   └── error.ejs          # Error page
│
├── public/
│   ├── css/style.css      # Custom styles + dark mode
│   ├── js/app.js          # Client-side JS
│   └── images/            # Static images + uploads/
│
└── utils/
    ├── generateToken.js   # JWT helpers
    ├── sendEmail.js       # Nodemailer + templates
    └── seeder.js          # Demo data seeder
```

---

## 🔌 API Reference

### Authentication

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register new user |
| POST | `/api/auth/login` | Public | Login + get JWT cookie |
| POST | `/api/auth/logout` | Auth | Clear JWT cookie |
| POST | `/api/auth/forgot-password` | Public | Send reset email |
| PUT | `/api/auth/reset-password/:token` | Public | Reset password |
| GET | `/api/auth/verify-email/:token` | Public | Verify email |

### Users (Admin)

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/users` | Admin | List all users (paginated) |
| GET | `/api/users/:id` | Admin | Get user by ID |
| PUT | `/api/users/:id` | Admin/Owner | Update user |
| DELETE | `/api/users/:id` | Admin | Delete user |
| PUT | `/api/users/:id/role` | Admin | Change user role |

### Profile

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/profile` | Auth | Get own profile |
| PUT | `/api/profile` | Auth | Update own profile |

---

## 🔒 Security Features

- **JWT** stored in HTTP-only, SameSite=Strict, Secure cookies
- **Bcrypt** password hashing (salt rounds: 12)
- **Helmet.js** HTTP security headers
- **Rate limiting**: 100 global / 10 auth per 15 minutes
- **express-mongo-sanitize** NoSQL injection prevention
- **xss-clean** Cross-site scripting prevention
- **CORS** configured for app origin only
- **Environment variables** via dotenv

---

## 📧 Gmail App Password Setup

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable 2-Step Verification
3. Go to App Passwords
4. Create a new app password for "Mail"
5. Use it as `EMAIL_PASS` in `.env`

---

## 🌐 Deployment (Render/Heroku)

1. Set environment variables on your platform
2. Set `NODE_ENV=production`
3. Set `MONGO_URI` to your Atlas connection string
4. Set `CLIENT_URL` to your deployed URL
5. Deploy!

---

## 📝 Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (`@$!%*?&#` etc.)

---

## 🧑‍💻 Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| Node.js | 18+ | Runtime |
| Express.js | 4.x | Web Framework |
| MongoDB | 7.x | Database |
| Mongoose | 8.x | ODM |
| EJS | 3.x | Templating |
| Bootstrap | 5.3 | UI Framework |
| bcryptjs | 2.x | Password Hashing |
| jsonwebtoken | 9.x | JWT |
| nodemailer | 6.x | Email |
| multer | 1.x | File Upload |
| helmet | 7.x | Security Headers |
| express-rate-limit | 7.x | Rate Limiting |
| express-validator | 7.x | Input Validation |
| express-mongo-sanitize | 2.x | NoSQL Injection |
| connect-flash | 0.1 | Flash Messages |
| morgan | 1.x | HTTP Logger |

---

*Built for Task 6: Database Integration and User Authentication*
