const fs = require('fs');
const path = require('path');

const UPLOADS_DIR = path.resolve(__dirname, '../../storage/uploads');
const CONVERTED_DIR = path.resolve(__dirname, '../../storage/converted');

// Ensure storage directories exist
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(CONVERTED_DIR)) {
  fs.mkdirSync(CONVERTED_DIR, { recursive: true });
}

/**
 * Validates that a file path remains strictly within the intended base directory (prevents path traversal)
 */
function assertSafePath(targetPath, baseDir) {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedBase = path.resolve(baseDir);
  if (!resolvedTarget.startsWith(resolvedBase)) {
    throw new Error('Security Violation: Invalid file path traversal attempt.');
  }
  return resolvedTarget;
}

/**
 * Resolves full path to an uploaded input file
 */
function getInputFilePath(storageKey) {
  return assertSafePath(path.join(UPLOADS_DIR, storageKey), UPLOADS_DIR);
}

/**
 * Resolves full path to a converted output file
 */
function getOutputFilePath(storageKey) {
  return assertSafePath(path.join(CONVERTED_DIR, storageKey), CONVERTED_DIR);
}

/**
 * Safely removes a file from disk
 */
function safeDeleteFile(filePath) {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
      return true;
    } catch (err) {
      console.warn(`[StorageService] Could not delete file ${filePath}: ${err.message}`);
      return false;
    }
  }
  return false;
}

module.exports = {
  UPLOADS_DIR,
  CONVERTED_DIR,
  assertSafePath,
  getInputFilePath,
  getOutputFilePath,
  safeDeleteFile
};

