const sharp = require('sharp');
const fs = require('fs');

// Maximum image pixel limit to prevent decompression bomb attacks (approx 40 megapixels)
const MAX_IMAGE_PIXELS = 40000000;
const MAX_DIMENSION = 12000;

/**
 * Converts image formats (JPG, PNG, WebP, AVIF, TIFF, GIF, SVG) using Sharp
 * - Correctly handles transparency when converting to JPEG (flattens onto white background)
 * - Auto-rotates according to EXIF orientation
 * - Validates dimensions against decompression bombs
 */
async function convertImage(inputPath, outputPath, sourceFormat, targetFormat, options = {}) {
  const normalizedSource = sourceFormat.toLowerCase().replace('.', '');
  const normalizedTarget = targetFormat.toLowerCase().replace('.', '');

  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input file not found at ${inputPath}`);
  }

  let sharpInstance = sharp(inputPath, { failOnError: false });

  // 1. Inspect metadata for decompression bomb protection
  const metadata = await sharpInstance.metadata();
  if (metadata.width && metadata.height) {
    const pixels = metadata.width * metadata.height;
    if (pixels > MAX_IMAGE_PIXELS || metadata.width > MAX_DIMENSION || metadata.height > MAX_DIMENSION) {
      throw new Error(
        `Image dimensions (${metadata.width}x${metadata.height}) exceed maximum permitted limits to prevent excessive memory usage.`
      );
    }
  }

  // 2. Automatically orient image based on EXIF tag
  sharpInstance = sharpInstance.rotate();

  // 3. Format-specific processing
  switch (normalizedTarget) {
    case 'jpg':
    case 'jpeg':
      // Transparency handling: Composite transparent layers over a clean white background
      if (metadata.hasAlpha || ['png', 'webp', 'svg', 'gif'].includes(normalizedSource)) {
        sharpInstance = sharpInstance.flatten({ background: '#ffffff' });
      }
      await sharpInstance.jpeg({ quality: options.quality || 90, mozjpeg: true }).toFile(outputPath);
      break;

    case 'png':
      await sharpInstance.png({ compressionLevel: 8 }).toFile(outputPath);
      break;

    case 'webp':
      await sharpInstance.webp({ quality: options.quality || 85 }).toFile(outputPath);
      break;

    case 'avif':
      await sharpInstance.avif({ quality: options.quality || 80 }).toFile(outputPath);
      break;

    case 'tiff':
    case 'tif':
      await sharpInstance.tiff({ compression: 'lzw' }).toFile(outputPath);
      break;

    default:
      throw new Error(`Unsupported image target format: ${targetFormat}`);
  }

  const stats = fs.statSync(outputPath);
  return {
    outputPath,
    outputSize: stats.size
  };
}

module.exports = {
  convertImage
};
