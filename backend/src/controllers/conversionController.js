const path = require('path');
const fs = require('fs');
const mime = require('mime-types');
const {
  getSupportedMetadata,
  getValidTargetFormats,
  isConversionSupported
} = require('../services/conversionRegistry');
const {
  processConversion,
  getConversionByPublicId,
  getDownloadableFile,
  deleteConversionRecord,
  getRecentConversionsBySession
} = require('../services/conversionService');
const { getInputFilePath, safeDeleteFile } = require('../services/storageService');
const { validateUploadedFile } = require('../utils/fileValidation');
const { sanitizeFilename } = require('../utils/filenameUtils');

/**
 * GET /api/conversions/supported
 * Returns all supported input/output formats and verified system capabilities
 */
async function getSupportedConversions(req, res, next) {
  try {
    const metadata = await getSupportedMetadata();
    return res.json({
      success: true,
      data: metadata
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/conversions/upload
 * Validates file signature, size, and structure before storing in private temporary directory
 */
async function uploadFile(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'NO_FILE_UPLOADED',
          message: 'No file received. Please choose a valid file to upload.'
        },
        message: 'No file received. Please choose a valid file to upload.'
      });
    }

    const file = req.file;
    const cleanOriginal = sanitizeFilename(file.originalname);

    // Deep content validation (magic bytes, 0-byte, extension mismatch)
    const validation = validateUploadedFile(file.path, cleanOriginal);
    if (!validation.valid) {
      // Remove invalid or spoofed file immediately
      safeDeleteFile(file.path);
      return res.status(400).json({
        success: false,
        error: {
          code: validation.code,
          message: validation.message
        },
        message: validation.message
      });
    }

    const ext = path.extname(cleanOriginal).toLowerCase().replace('.', '');
    const validTargets = getValidTargetFormats(ext);

    const filePayload = {
      storageKey: file.filename,
      originalFilename: cleanOriginal,
      size: file.size,
      mimeType: file.mimetype || mime.lookup(ext) || 'application/octet-stream',
      extension: ext,
      supportedTargets: validTargets
    };

    return res.status(200).json({
      success: true,
      message: 'File successfully uploaded and validated.',
      file: filePayload,
      data: filePayload
    });
  } catch (err) {
    if (req.file && req.file.path) {
      safeDeleteFile(req.file.path);
    }
    next(err);
  }
}

/**
 * POST /api/conversions/convert
 * Initiates the asynchronous conversion pipeline for validated files
 */
async function convertFile(req, res, next) {
  try {
    const storageKey = req.body.storageKey || req.body.fileKey;
    const originalFilename = req.body.originalFilename || req.body.originalName;
    const targetFormat = req.body.targetFormat;
    const sessionReference = req.headers['x-session-id'] || req.body.sessionReference || null;

    if (!storageKey || !originalFilename || !targetFormat) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_PARAMETERS',
          message: 'Missing required fields: storageKey, originalFilename, and targetFormat are required.'
        },
        message: 'storageKey, originalFilename, and targetFormat are required.'
      });
    }

    const cleanOriginal = sanitizeFilename(originalFilename);
    const inputExt = path.extname(cleanOriginal).toLowerCase().replace('.', '');
    const cleanTarget = targetFormat.toLowerCase().replace('.', '');

    if (!isConversionSupported(inputExt, cleanTarget)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'UNSUPPORTED_CONVERSION',
          message: `Conversion from .${inputExt.toUpperCase()} to .${cleanTarget.toUpperCase()} is not currently supported.`
        },
        message: `Conversion from .${inputExt.toUpperCase()} to .${cleanTarget.toUpperCase()} is not currently supported.`
      });
    }

    let inputPath;
    try {
      inputPath = getInputFilePath(storageKey);
    } catch (e) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_STORAGE_KEY', message: 'Invalid storage reference provided.' },
        message: 'Invalid storage reference provided.'
      });
    }

    if (!fs.existsSync(inputPath)) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'FILE_EXPIRED',
          message: 'Uploaded source file was not found or has expired. Please re-upload.'
        },
        message: 'Uploaded source file was not found or has expired. Please re-upload.'
      });
    }

    const stats = fs.statSync(inputPath);

    // Trigger anonymous conversion service
    const result = await processConversion({
      sessionReference,
      originalFilename: cleanOriginal,
      sourceFormat: inputExt,
      targetFormat: cleanTarget,
      uploadedFile: {
        path: inputPath,
        filename: storageKey,
        size: stats.size
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Conversion completed successfully.',
      data: {
        conversionId: result.publicConversionId,
        publicConversionId: result.publicConversionId,
        status: result.status,
        originalFilename: result.originalFilename,
        convertedFilename: result.convertedFilename,
        sourceFormat: result.sourceFormat,
        targetFormat: result.targetFormat,
        inputSize: result.inputSize,
        outputSize: result.outputSize,
        completedAt: result.completedAt,
        expiresAt: result.expiresAt,
        downloadAvailable: true
      }
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'CONVERSION_FAILED',
        message: err.message || 'An error occurred during file conversion.'
      },
      message: err.message || 'An error occurred during file conversion.'
    });
  }
}

/**
 * GET /api/conversions/:id/status
 * Queries real-time conversion state using unguessable public ID
 */
async function getConversionStatus(req, res, next) {
  try {
    const record = await getConversionByPublicId(req.params.id);
    if (!record) {
      return res.status(404).json({
        success: false,
        error: { code: 'JOB_NOT_FOUND', message: 'Conversion job not found.' },
        message: 'Conversion job not found.'
      });
    }

    return res.json({
      success: true,
      data: {
        conversionId: record.public_conversion_id,
        publicConversionId: record.public_conversion_id,
        status: record.status,
        originalFilename: record.original_filename,
        convertedFilename: record.convertedFilename,
        sourceFormat: record.source_format,
        targetFormat: record.target_format,
        inputSize: record.input_size,
        outputSize: record.output_size,
        errorCode: record.safe_error_code,
        createdAt: record.created_at,
        completedAt: record.completed_at,
        expiresAt: record.expires_at,
        downloadAvailable: record.status === 'completed' && record.hasOutputFile
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/conversions/:id/download
 * Downloads the converted file securely with sanitized Content-Disposition
 */
async function downloadConvertedFile(req, res, next) {
  try {
    const { filePath, downloadName } = await getDownloadableFile(req.params.id);

    res.download(filePath, downloadName, (err) => {
      if (err && !res.headersSent) {
        console.error('[Download Error]:', err.message);
        res.status(500).json({
          success: false,
          error: { code: 'DOWNLOAD_FAILED', message: 'Error delivering the converted file.' },
          message: 'Error delivering the converted file.'
        });
      }
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      error: { code: 'DOWNLOAD_UNAVAILABLE', message: err.message },
      message: err.message
    });
  }
}

/**
 * GET /api/conversions/:id/view
 * Displays/streams the converted file inline for secure browser preview
 */
async function viewConvertedFile(req, res, next) {
  try {
    const { filePath, downloadName } = await getDownloadableFile(req.params.id);

    const ext = path.extname(downloadName).toLowerCase().replace('.', '');
    const mimeType = mime.lookup(ext) || 'application/octet-stream';

    res.removeHeader('X-Frame-Options');
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${downloadName}"`);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Security-Policy', "frame-ancestors *");
    return res.sendFile(filePath);
  } catch (err) {
    return res.status(400).json({
      success: false,
      error: { code: 'PREVIEW_UNAVAILABLE', message: err.message },
      message: err.message
    });
  }
}

/**
 * DELETE /api/conversions/:id
 * Cancels or permanently removes a conversion and its temporary storage
 */
async function deleteConversion(req, res, next) {
  try {
    const deleted = await deleteConversionRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: { code: 'JOB_NOT_FOUND', message: 'Conversion record not found.' },
        message: 'Conversion record not found.'
      });
    }

    return res.json({
      success: true,
      message: 'Conversion record and associated temporary files deleted successfully.'
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/history/recent
 * Returns recent anonymous conversion records for the current session reference
 */
async function getRecentHistory(req, res, next) {
  try {
    const sessionReference = req.headers['x-session-id'] || req.query.sessionId || null;
    const records = await getRecentConversionsBySession(sessionReference);
    return res.json({
      success: true,
      data: records
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSupportedConversions,
  uploadFile,
  convertFile,
  getConversionStatus,
  downloadConvertedFile,
  viewConvertedFile,
  deleteConversion,
  getRecentHistory
};
