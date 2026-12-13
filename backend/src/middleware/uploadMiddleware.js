const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { UPLOADS_DIR, CONVERTED_DIR } = require('../services/storageService');
const { validateFilenameSecurity } = require('../utils/filenameUtils');
require('dotenv').config();

const MAX_FILE_SIZE_MB = parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 50;

// Whitelist of supported extensions
const ALLOWED_EXTENSIONS = new Set([
  // Images
  'jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff', 'tif', 'bmp', 'gif', 'svg',
  // Documents & Text
  'pdf', 'txt', 'docx', 'doc', 'pptx', 'ppt', 'md',
  // Spreadsheets
  'csv', 'xlsx', 'xls', 'json',
  // Audio
  'mp3', 'wav', 'ogg', 'm4a', 'flac',
  // Video
  'mp4', 'webm', 'mov', 'avi', 'mkv',
  // Archive
  'zip'
]);

// Explicit blacklist for dangerous executables and scripts
const DANGEROUS_EXTENSIONS = new Set([
  'exe', 'bat', 'cmd', 'sh', 'vbs', 'ps1', 'js', 'py', 'php', 'dll', 'so', 'com', 'msi', 'jar', 'apk', 'vbe', 'wsf'
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    // Generate unpredictable internal storage key
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    const storageKey = `${uuidv4()}_${Date.now()}.${ext || 'bin'}`;
    cb(null, storageKey);
  }
});

function fileFilter(req, file, cb) {
  const cleanName = path.basename(file.originalname || '');

  // Filename security check
  const secCheck = validateFilenameSecurity(cleanName);
  if (!secCheck.valid) {
    return cb(new Error(secCheck.error), false);
  }

  const ext = path.extname(cleanName).toLowerCase().replace('.', '');

  if (DANGEROUS_EXTENSIONS.has(ext)) {
    return cb(new Error(`Security policy blocked file type .${ext}.`), false);
  }

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return cb(
      new Error(
        `Unsupported file format .${ext || 'unknown'}. Please select a supported file.`
      ),
      false
    );
  }

  cb(null, true);
}

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_MB * 1024 * 1024,
    files: 1 // Single file per conversion
  },
  fileFilter
});

module.exports = {
  upload,
  UPLOADS_DIR,
  CONVERTED_DIR,
  ALLOWED_EXTENSIONS
};
