const rateLimit = require('express-rate-limit');
require('dotenv').config();

const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000;
const MAX_GLOBAL = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 300;

// Standard API rate limiter
const globalLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: MAX_GLOBAL,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please wait a few minutes before trying again.'
    }
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Stricter upload rate limiter (e.g. 60 uploads per 15 min per IP)
const uploadLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: 60,
  message: {
    success: false,
    error: {
      code: 'UPLOAD_QUOTA_EXCEEDED',
      message: 'Upload rate limit reached. Please wait a short while before uploading more files.'
    }
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Stricter conversion rate limiter (e.g. 40 conversion requests per 15 min per IP)
const conversionLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: 40,
  message: {
    success: false,
    error: {
      code: 'CONVERSION_QUOTA_EXCEEDED',
      message: 'Conversion limit reached for this session. Please wait a short while.'
    }
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = {
  globalLimiter,
  uploadLimiter,
  conversionLimiter
};

