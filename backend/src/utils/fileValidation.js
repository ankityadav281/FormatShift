const fs = require('fs');
const path = require('path');

// Maximum file upload limit in bytes (50 MB default)
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE, 10) || 50 * 1024 * 1024;

/**
 * Inspects initial bytes of a file to verify its actual binary signature (magic bytes)
 */
function detectMagicBytes(buffer) {
  if (!buffer || buffer.length < 4) return null;

  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }

  // GIF: GIF87a or GIF89a
  const gifHeader = buffer.slice(0, 6).toString('ascii');
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
    return 'gif';
  }

  // PDF: %PDF
  const pdfHeader = buffer.slice(0, 4).toString('ascii');
  if (pdfHeader === '%PDF') {
    return 'pdf';
  }

  // RIFF container: can be WEBP or WAV
  if (buffer.slice(0, 4).toString('ascii') === 'RIFF' && buffer.length >= 12) {
    const riffType = buffer.slice(8, 12).toString('ascii');
    if (riffType === 'WEBP') return 'webp';
    if (riffType === 'WAVE') return 'wav';
  }

  // ZIP based archive: ZIP, DOCX, XLSX, PPTX
  if (buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) {
    return 'zip_archive';
  }

  // TIFF: II (little-endian) or MM (big-endian)
  if (
    (buffer[0] === 0x49 && buffer[1] === 0x49 && buffer[2] === 0x2a && buffer[3] === 0x00) ||
    (buffer[0] === 0x4d && buffer[1] === 0x4d && buffer[2] === 0x00 && buffer[3] === 0x2a)
  ) {
    return 'tiff';
  }

  // MP3: ID3 header or sync word FF FB / FF F3 / FF F2
  if (buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33) {
    return 'mp3';
  }
  if (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) {
    return 'mp3';
  }

  // MP4 / QuickTime: 'ftyp' at offset 4
  if (buffer.length >= 12 && buffer.slice(4, 8).toString('ascii') === 'ftyp') {
    return 'mp4';
  }

  // WebM: 1A 45 DF A3
  if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) {
    return 'webm';
  }

  return null;
}

/**
 * Validates an uploaded file on disk.
 * Returns { valid: true } or { valid: false, code: '...', message: '...' }
 */
function validateUploadedFile(filePath, originalFilename) {
  if (!fs.existsSync(filePath)) {
    return {
      valid: false,
      code: 'FILE_NOT_FOUND',
      message: 'Uploaded file could not be located in temporary storage.'
    };
  }

  const stats = fs.statSync(filePath);

  // 1. Zero-byte file check
  if (stats.size === 0) {
    return {
      valid: false,
      code: 'FILE_EMPTY',
      message: 'The selected file is empty (0 bytes). Please upload a valid file.'
    };
  }

  // 2. Maximum file size check
  if (stats.size > MAX_FILE_SIZE) {
    const maxMb = Math.round(MAX_FILE_SIZE / (1024 * 1024));
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: `The uploaded file exceeds the maximum permitted size limit of ${maxMb}MB.`
    };
  }

  const rawExt = path.extname(originalFilename || '').toLowerCase().replace('.', '');
  if (!rawExt) {
    return {
      valid: false,
      code: 'MISSING_EXTENSION',
      message: 'The file name does not include a valid extension.'
    };
  }

  // 3. Read header bytes (first 64 bytes)
  const fd = fs.openSync(filePath, 'r');
  const buffer = Buffer.alloc(64);
  const bytesRead = fs.readSync(fd, buffer, 0, 64, 0);
  fs.closeSync(fd);

  if (bytesRead < 4) {
    return {
      valid: false,
      code: 'FILE_TRUNCATED',
      message: 'The file is too small to contain valid format headers.'
    };
  }

  const magic = detectMagicBytes(buffer);

  // 4. File extension spoofing verification
  const binaryImageExts = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'tiff', 'tif'];
  if (binaryImageExts.includes(rawExt)) {
    if (!magic) {
      return {
        valid: false,
        code: 'SIGNATURE_MISMATCH',
        message: `File content does not match the declared .${rawExt.toUpperCase()} image format.`
      };
    }
    if ((rawExt === 'jpg' || rawExt === 'jpeg') && magic !== 'jpg') {
      return {
        valid: false,
        code: 'SIGNATURE_MISMATCH',
        message: 'File content does not match the declared JPEG format.'
      };
    }
    if (rawExt === 'png' && magic !== 'png') {
      return {
        valid: false,
        code: 'SIGNATURE_MISMATCH',
        message: 'File content does not match the declared PNG format.'
      };
    }
    if (rawExt === 'webp' && magic !== 'webp') {
      return {
        valid: false,
        code: 'SIGNATURE_MISMATCH',
        message: 'File content does not match the declared WebP format.'
      };
    }
  }

  if (rawExt === 'pdf') {
    if (magic !== 'pdf') {
      return {
        valid: false,
        code: 'SIGNATURE_MISMATCH',
        message: 'File content does not appear to be a valid PDF document.'
      };
    }
  }

  if (rawExt === 'docx' || rawExt === 'xlsx' || rawExt === 'pptx') {
    if (magic !== 'zip_archive') {
      return {
        valid: false,
        code: 'SIGNATURE_MISMATCH',
        message: `File content does not appear to be a valid Microsoft Office (.${rawExt.toUpperCase()}) document.`
      };
    }
  }

  if (rawExt === 'wav' && magic && magic !== 'wav') {
    return {
      valid: false,
      code: 'SIGNATURE_MISMATCH',
      message: 'File content does not appear to be a valid WAV audio file.'
    };
  }

  return {
    valid: true,
    fileSize: stats.size,
    extension: rawExt,
    magicType: magic
  };
}

module.exports = {
  MAX_FILE_SIZE,
  detectMagicBytes,
  validateUploadedFile
};
