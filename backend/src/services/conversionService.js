const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const { getConversionHandler, isConversionSupported } = require('./conversionRegistry');
const { UPLOADS_DIR, CONVERTED_DIR, getInputFilePath, getOutputFilePath, safeDeleteFile } = require('./storageService');
const { sanitizeFilename } = require('../utils/filenameUtils');
require('dotenv').config();

const RETENTION_PERIOD_MINUTES = parseInt(process.env.FILE_RETENTION_MINUTES || process.env.RETENTION_PERIOD_MINUTES, 10) || 60;
const CONVERSION_TIMEOUT_MS = parseInt(process.env.CONVERSION_TIMEOUT_MS, 10) || 50000;

/**
 * Creates and processes an anonymous file conversion
 */
async function processConversion({
  sessionReference = null,
  originalFilename,
  sourceFormat,
  targetFormat,
  uploadedFile
}) {
  const normSource = sourceFormat.toLowerCase().replace('.', '');
  const normTarget = targetFormat.toLowerCase().replace('.', '');

  if (!isConversionSupported(normSource, normTarget)) {
    throw new Error(`Conversion from .${normSource.toUpperCase()} to .${normTarget.toUpperCase()} is not supported.`);
  }

  const internalId = uuidv4();
  const publicConversionId = uuidv4();
  const inputSize = uploadedFile.size;
  const inputStorageKey = uploadedFile.filename;
  const inputPath = uploadedFile.path;

  // Calculate expiration timestamp
  const expiresAt = new Date(Date.now() + RETENTION_PERIOD_MINUTES * 60 * 1000);
  const cleanOriginalName = sanitizeFilename(originalFilename, normSource);

  // 1. Insert initial pending conversion record
  await db.query(
    `INSERT INTO conversions (id, public_conversion_id, session_reference, original_filename, source_format, target_format, input_size, status, safe_error_code, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [internalId, publicConversionId, sessionReference, cleanOriginalName, normSource, normTarget, inputSize, 'processing', null, expiresAt]
  );

  // 2. Insert input file record in conversion_files
  await db.query(
    `INSERT INTO conversion_files (conversion_id, storage_key, file_role, file_size)
     VALUES (?, ?, ?, ?)`,
    [internalId, inputStorageKey, 'input', inputSize]
  );

  // 3. Prepare target output path
  const outputStorageKey = `${uuidv4()}.${normTarget}`;
  const outputPath = getOutputFilePath(outputStorageKey);
  const tempDir = path.join(CONVERTED_DIR, `temp_${internalId}`);

  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  try {
    const handler = getConversionHandler(normSource, normTarget);

    // Conversion promise with timeout guard
    const conversionPromise = handler({
      inputPath,
      outputPath,
      sourceFormat: normSource,
      targetFormat: normTarget,
      originalFilename: cleanOriginalName,
      tempDir
    });

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error('CONVERSION_TIMEOUT: Operation exceeded maximum processing limit.')),
        CONVERSION_TIMEOUT_MS
      )
    );

    const result = await Promise.race([conversionPromise, timeoutPromise]);

    const completedAt = new Date();
    const outputSize = result.outputSize || (fs.existsSync(outputPath) ? fs.statSync(outputPath).size : 0);

    // Clean up temporary processing scratch directory
    if (fs.existsSync(tempDir)) {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch (e) {}
    }

    // 4. Update status to completed
    await db.query(
      `UPDATE conversions 
       SET status = 'completed', output_size = ?, completed_at = ? 
       WHERE id = ?`,
      [outputSize, completedAt, internalId]
    );

    // 5. Insert output file record in conversion_files
    await db.query(
      `INSERT INTO conversion_files (conversion_id, storage_key, file_role, file_size)
       VALUES (?, ?, ?, ?)`,
      [internalId, outputStorageKey, 'output', outputSize]
    );

    // Compute safe converted display filename
    const baseOriginal = path.basename(cleanOriginalName, path.extname(cleanOriginalName));
    const convertedFilename = `${baseOriginal}.${normTarget}`;

    return {
      publicConversionId,
      status: 'completed',
      originalFilename: cleanOriginalName,
      convertedFilename,
      sourceFormat: normSource,
      targetFormat: normTarget,
      inputSize,
      outputSize,
      completedAt,
      expiresAt,
      downloadAvailable: true
    };
  } catch (err) {
    console.error(`[Conversion Failed ${internalId}]:`, err.message);

    // Clean up temporary directory and partial output file
    if (fs.existsSync(tempDir)) {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch (e) {}
    }
    safeDeleteFile(outputPath);

    const safeCode = err.message.includes('CONVERSION_TIMEOUT')
      ? 'CONVERSION_TIMEOUT'
      : err.message.includes('corrupt') || err.message.includes('Invalid')
      ? 'FILE_CORRUPTED'
      : 'PROCESSING_ERROR';

    // Update status to failed
    await db.query(
      `UPDATE conversions 
       SET status = 'failed', safe_error_code = ? 
       WHERE id = ?`,
      [safeCode, internalId]
    );

    throw new Error(err.message || 'Unable to process this file. Please ensure it is not corrupted or password-protected.');
  }
}

/**
 * Retrieves conversion status and metadata by public conversion ID
 */
async function getConversionByPublicId(publicId) {
  if (!publicId) return null;

  const rows = await db.query(
    'SELECT * FROM conversions WHERE public_conversion_id = ? OR id = ?',
    [publicId, publicId]
  );
  if (!rows || rows.length === 0) return null;

  const conv = rows[0];
  const files = await db.query('SELECT * FROM conversion_files WHERE conversion_id = ?', [conv.id]);

  const outputFile = files.find((f) => f.file_role === 'output');
  const baseOriginal = path.basename(conv.original_filename, path.extname(conv.original_filename));

  const isExpired = conv.expires_at ? new Date() > new Date(conv.expires_at) : false;
  const currentStatus = isExpired ? 'expired' : conv.status;

  return {
    ...conv,
    status: currentStatus,
    convertedFilename: `${baseOriginal}.${conv.target_format}`,
    hasOutputFile: !!outputFile && fs.existsSync(getOutputFilePath(outputFile.storage_key))
  };
}

/**
 * Retrieves output file descriptor for secure download
 */
async function getDownloadableFile(publicId) {
  const conv = await getConversionByPublicId(publicId);
  if (!conv) {
    throw new Error('Conversion record not found.');
  }

  if (conv.status === 'expired' || (conv.expires_at && new Date() > new Date(conv.expires_at))) {
    throw new Error('This file has expired and has been safely removed per the retention policy.');
  }

  if (conv.status !== 'completed') {
    throw new Error(`File is not ready for download. Current status: ${conv.status}`);
  }

  const files = await db.query(
    "SELECT * FROM conversion_files WHERE conversion_id = ? AND file_role = 'output'",
    [conv.id]
  );

  if (!files || files.length === 0) {
    throw new Error('Converted file record not found.');
  }

  const storageKey = files[0].storage_key;
  const filePath = getOutputFilePath(storageKey);

  if (!fs.existsSync(filePath)) {
    throw new Error('The converted file is no longer available in temporary storage.');
  }

  const baseOriginal = path.basename(conv.original_filename, path.extname(conv.original_filename));
  const downloadName = `${baseOriginal}.${conv.target_format}`;

  return {
    filePath,
    downloadName,
    size: files[0].file_size,
    targetFormat: conv.target_format
  };
}

/**
 * Deletes a conversion entry and associated files
 */
async function deleteConversionRecord(publicId) {
  const conv = await getConversionByPublicId(publicId);
  if (!conv) return false;

  // Remove files from disk
  const files = await db.query('SELECT * FROM conversion_files WHERE conversion_id = ?', [conv.id]);
  for (const f of files) {
    const p = f.file_role === 'input' ? getInputFilePath(f.storage_key) : getOutputFilePath(f.storage_key);
    safeDeleteFile(p);
  }

  await db.query('DELETE FROM conversions WHERE id = ?', [conv.id]);
  return true;
}

/**
 * Fetches recent anonymous conversions for a given session reference
 */
async function getRecentConversionsBySession(sessionReference) {
  if (!sessionReference) return [];
  const rows = await db.query(
    'SELECT * FROM conversions WHERE session_reference = ? ORDER BY created_at DESC LIMIT 20',
    [sessionReference]
  );
  return (rows || []).map((conv) => {
    const baseOriginal = path.basename(conv.original_filename, path.extname(conv.original_filename));
    const isExpired = conv.expires_at ? new Date() > new Date(conv.expires_at) : false;
    return {
      publicConversionId: conv.public_conversion_id,
      originalFilename: conv.original_filename,
      convertedFilename: `${baseOriginal}.${conv.target_format}`,
      sourceFormat: conv.source_format,
      targetFormat: conv.target_format,
      inputSize: conv.input_size,
      outputSize: conv.output_size,
      status: isExpired ? 'expired' : conv.status,
      createdAt: conv.created_at,
      expiresAt: conv.expires_at
    };
  });
}

module.exports = {
  processConversion,
  getConversionByPublicId,
  getDownloadableFile,
  deleteConversionRecord,
  getRecentConversionsBySession
};
