const path = require('path');

/**
 * Sanitizes an incoming original filename for safe display, logging, and Content-Disposition.
 * - Strips directory traversal (../, ..\)
 * - Strips null bytes and control characters
 * - Strips dangerous OS characters (\ / : * ? " < > |)
 * - Limits maximum length
 * - Preserves sensible extension
 */
function sanitizeFilename(rawFilename, defaultExtension = '') {
  if (!rawFilename || typeof rawFilename !== 'string') {
    return `file_${Date.now()}${defaultExtension ? `.${defaultExtension}` : ''}`;
  }

  // Strip null bytes and control chars
  let cleaned = rawFilename.replace(/[\x00-\x1f\x7f]/g, '');

  // Extract base filename (prevent path traversal)
  cleaned = path.basename(cleaned);

  // Remove reserved Windows/Unix filesystem characters
  cleaned = cleaned.replace(/[\\/:*?"<>|]/g, '_');

  // Replace multiple sequential dots except before extension
  cleaned = cleaned.replace(/\.{2,}/g, '.');

  // Limit filename length to 120 characters while preserving extension
  const ext = path.extname(cleaned);
  const base = path.basename(cleaned, ext);
  const safeBase = base.slice(0, 100).trim() || 'converted_file';
  const safeExt = ext || (defaultExtension ? `.${defaultExtension}` : '');

  return `${safeBase}${safeExt}`;
}

/**
 * Validates whether a filename poses security risks.
 */
function validateFilenameSecurity(filename) {
  if (!filename || typeof filename !== 'string') {
    return { valid: false, error: 'Filename is missing or invalid' };
  }

  if (filename.length > 255) {
    return { valid: false, error: 'Filename exceeds maximum length of 255 characters' };
  }

  // Check for path traversal attempts
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\') || filename.includes('\0')) {
    return { valid: false, error: 'Filename contains illegal path traversal characters' };
  }

  const ext = path.extname(filename);
  if (!ext || ext.length <= 1) {
    return { valid: false, error: 'Filename must have a valid file extension' };
  }

  return { valid: true };
}

module.exports = {
  sanitizeFilename,
  validateFilenameSecurity
};

