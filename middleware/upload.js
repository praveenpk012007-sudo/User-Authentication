// ============================================================
// middleware/upload.js
// Multer configuration for profile image uploads
// ============================================================

const multer = require('multer');
const path = require('path');
const { AppError } = require('./errorHandler');

// ============================================================
// Disk Storage Configuration
// ============================================================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../public/images/uploads'));
  },
  filename: (req, file, cb) => {
    // Generate unique filename: userId-timestamp.ext
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `user-${req.user._id}-${Date.now()}${ext}`;
    cb(null, filename);
  },
});

// ============================================================
// File Filter: Accept only images
// ============================================================
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new AppError('Only image files are allowed (JPEG, JPG, PNG, GIF, WEBP)', 400), false);
  }
};

// ============================================================
// Multer Upload Instance
// ============================================================
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 2 * 1024 * 1024, // 2MB default
  },
});

module.exports = upload;
