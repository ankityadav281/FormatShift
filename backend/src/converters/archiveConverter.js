const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const AdmZip = require('adm-zip');

/**
 * Compresses an input file into a ZIP archive
 */
async function fileToZip(inputPath, outputPath, originalFilename) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outputPath);
    const archive = archiver('zip', {
      zlib: { level: 9 } // Maximum compression
    });

    output.on('close', () => {
      const stats = fs.statSync(outputPath);
      resolve({
        outputPath,
        outputSize: stats.size
      });
    });

    archive.on('error', (err) => {
      reject(err);
    });

    archive.pipe(output);
    archive.file(inputPath, { name: originalFilename || path.basename(inputPath) });
    archive.finalize();
  });
}

/**
 * Extracts a ZIP archive safely and re-bundles or summarizes extracted entries
 */
async function extractZip(inputPath, outputDir, outputPath) {
  try {
    const zip = new AdmZip(inputPath);
    const zipEntries = zip.getEntries();

    // Verify Zip Slip vulnerability
    for (const entry of zipEntries) {
      const destPath = path.resolve(outputDir, entry.entryName);
      if (!destPath.startsWith(path.resolve(outputDir))) {
        throw new Error('Security Error: Malicious zip entry detected (path traversal attempt).');
      }
    }

    // Extract all
    zip.extractAllTo(outputDir, true);

    // If target is a re-bundled clean tar/zip or manifest:
    const manifest = zipEntries.map((e) => ({
      name: e.entryName,
      isDirectory: e.isDirectory,
      size: e.header.size,
      compressedSize: e.header.compressedSize
    }));

    // Write extraction summary manifest as JSON if requested
    fs.writeFileSync(outputPath, JSON.stringify({ extractedEntries: manifest }, null, 2), 'utf8');

    const stats = fs.statSync(outputPath);
    return {
      outputPath,
      outputSize: stats.size,
      extractedCount: zipEntries.length
    };
  } catch (err) {
    throw new Error(`Zip extraction failed: ${err.message}`);
  }
}

module.exports = {
  fileToZip,
  extractZip
};

