const { convertImage } = require('../converters/imageConverter');
const { txtToPdf, imageToPdf } = require('../converters/pdfConverter');
const { csvToXlsx, xlsxToCsv, csvToJson } = require('../converters/spreadsheetConverter');
const { txtToDocx, docxToPdf, officeToPdf, pdfToDocx, pdfToTxt, checkLibreOfficeAvailability } = require('../converters/documentConverter');
const { fileToZip, extractZip } = require('../converters/archiveConverter');
const { convertMedia, checkFFmpegAvailability } = require('../converters/audioConverter');

// Master map of supported input formats and their target formats
const CONVERSION_MAP = {
  // Image formats
  jpg: ['png', 'webp', 'avif', 'tiff', 'pdf', 'zip'],
  jpeg: ['png', 'webp', 'avif', 'tiff', 'pdf', 'zip'],
  png: ['jpg', 'webp', 'avif', 'tiff', 'pdf', 'zip'],
  webp: ['jpg', 'png', 'avif', 'tiff', 'pdf', 'zip'],
  avif: ['jpg', 'png', 'webp', 'pdf', 'zip'],
  tiff: ['jpg', 'png', 'webp', 'pdf', 'zip'],
  tif: ['jpg', 'png', 'webp', 'pdf', 'zip'],
  gif: ['jpg', 'png', 'webp', 'pdf', 'zip'],
  svg: ['png', 'jpg', 'webp', 'pdf', 'zip'],

  // Document & Text formats
  txt: ['pdf', 'docx', 'zip'],
  docx: ['pdf', 'txt', 'zip'],
  pdf: ['docx', 'txt', 'zip'],
  pptx: ['pdf', 'zip'],

  // Spreadsheets
  csv: ['xlsx', 'json', 'zip'],
  xlsx: ['csv', 'json', 'zip'],

  // Audio formats
  wav: ['mp3', 'ogg', 'zip'],
  mp3: ['wav', 'ogg', 'zip'],

  // Video formats
  mp4: ['mp3', 'zip'],
  webm: ['mp3', 'zip'],

  // Archive format
  zip: ['json']
};

// Organized catalog for frontend cards and navigation
const CATEGORIES = [
  {
    id: 'document',
    name: 'Document Converter',
    description: 'Transform documents between PDF, Word DOCX, and plain text with formatting preserved.',
    icon: 'FileText',
    formats: ['txt', 'docx', 'pdf'],
    pairs: [
      { from: 'txt', to: 'pdf' },
      { from: 'txt', to: 'docx' },
      { from: 'docx', to: 'pdf' },
      { from: 'docx', to: 'txt' },
      { from: 'pdf', to: 'docx' },
      { from: 'pdf', to: 'txt' }
    ]
  },
  {
    id: 'image',
    name: 'Image Converter',
    description: 'Convert images across JPG, PNG, WebP, AVIF, and TIFF with smart transparency handling.',
    icon: 'Image',
    formats: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff', 'gif', 'svg'],
    pairs: [
      { from: 'jpg', to: 'png' },
      { from: 'png', to: 'jpg' },
      { from: 'jpg', to: 'webp' },
      { from: 'png', to: 'webp' },
      { from: 'webp', to: 'png' },
      { from: 'webp', to: 'jpg' },
      { from: 'jpg', to: 'pdf' },
      { from: 'png', to: 'pdf' }
    ]
  },
  {
    id: 'spreadsheet',
    name: 'Spreadsheet Converter',
    description: 'Convert CSV datasets to styled Excel spreadsheets and export Excel sheets to CSV or JSON.',
    icon: 'Table',
    formats: ['csv', 'xlsx'],
    pairs: [
      { from: 'csv', to: 'xlsx' },
      { from: 'xlsx', to: 'csv' },
      { from: 'csv', to: 'json' },
      { from: 'xlsx', to: 'json' }
    ]
  },
  {
    id: 'presentation',
    name: 'Presentation Converter',
    description: 'Convert presentation slides (PPTX) to clean, portable PDF documents.',
    icon: 'Presentation',
    formats: ['pptx'],
    pairs: [
      { from: 'pptx', to: 'pdf' }
    ]
  },
  {
    id: 'audio',
    name: 'Audio Converter',
    description: 'Transcode high-fidelity audio streams between WAV, MP3, and OGG formats.',
    icon: 'Music',
    formats: ['wav', 'mp3'],
    pairs: [
      { from: 'wav', to: 'mp3' },
      { from: 'mp3', to: 'wav' }
    ]
  },
  {
    id: 'video',
    name: 'Video Converter',
    description: 'Extract crisp audio tracks directly from MP4 and WebM videos into MP3 audio.',
    icon: 'Video',
    formats: ['mp4', 'webm'],
    pairs: [
      { from: 'mp4', to: 'mp3' },
      { from: 'webm', to: 'mp3' }
    ]
  },
  {
    id: 'archive',
    name: 'Archive & Compression',
    description: 'Compress any file into a standard ZIP archive or inspect archive contents.',
    icon: 'Archive',
    formats: ['zip'],
    pairs: [
      { from: 'any', to: 'zip' },
      { from: 'zip', to: 'json' }
    ]
  }
];

function getValidTargetFormats(sourceFormat) {
  const norm = (sourceFormat || '').toLowerCase().replace('.', '');
  return CONVERSION_MAP[norm] || ['zip'];
}

function isConversionSupported(sourceFormat, targetFormat) {
  const normSource = (sourceFormat || '').toLowerCase().replace('.', '');
  const normTarget = (targetFormat || '').toLowerCase().replace('.', '');

  if (normTarget === 'zip') return true; // Any single file can be zipped
  const targets = CONVERSION_MAP[normSource];
  return targets ? targets.includes(normTarget) : false;
}

/**
 * Returns the exact processor function to execute the conversion
 */
function getConversionHandler(sourceFormat, targetFormat) {
  const src = (sourceFormat || '').toLowerCase().replace('.', '');
  const tgt = (targetFormat || '').toLowerCase().replace('.', '');

  // 1. Any file to ZIP
  if (tgt === 'zip') {
    return async ({ inputPath, outputPath, originalFilename }) => {
      return fileToZip(inputPath, outputPath, originalFilename);
    };
  }

  // 2. ZIP extraction
  if (src === 'zip' && tgt === 'json') {
    return async ({ inputPath, outputPath, tempDir }) => {
      return extractZip(inputPath, tempDir, outputPath);
    };
  }

  // 3. Image to Image (Sharp)
  const imageFormats = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff', 'tif', 'gif', 'svg'];
  if (imageFormats.includes(src) && imageFormats.includes(tgt)) {
    return async ({ inputPath, outputPath }) => {
      return convertImage(inputPath, outputPath, src, tgt);
    };
  }

  // 4. Image to PDF
  if (imageFormats.includes(src) && tgt === 'pdf') {
    return async ({ inputPath, outputPath }) => {
      return imageToPdf(inputPath, outputPath, src);
    };
  }

  // 5. TXT to PDF
  if (src === 'txt' && tgt === 'pdf') {
    return async ({ inputPath, outputPath }) => {
      return txtToPdf(inputPath, outputPath);
    };
  }

  // 6. TXT to DOCX
  if (src === 'txt' && tgt === 'docx') {
    return async ({ inputPath, outputPath }) => {
      return txtToDocx(inputPath, outputPath);
    };
  }

  // 7. DOCX to PDF
  if (src === 'docx' && tgt === 'pdf') {
    return async ({ inputPath, outputPath, tempDir }) => {
      return docxToPdf(inputPath, outputPath, tempDir);
    };
  }

  // 8. PPTX to PDF
  if (src === 'pptx' && tgt === 'pdf') {
    return async ({ inputPath, outputPath, tempDir }) => {
      return officeToPdf(inputPath, outputPath, tempDir);
    };
  }

  // 9. PDF to DOCX
  if (src === 'pdf' && tgt === 'docx') {
    return async ({ inputPath, outputPath }) => {
      return pdfToDocx(inputPath, outputPath);
    };
  }

  // 10. PDF to TXT
  if (src === 'pdf' && tgt === 'txt') {
    return async ({ inputPath, outputPath }) => {
      return pdfToTxt(inputPath, outputPath);
    };
  }

  // 11. DOCX to TXT
  if (src === 'docx' && tgt === 'txt') {
    return async ({ inputPath, outputPath }) => {
      const mammoth = require('mammoth');
      const text = await mammoth.extractRawText({ path: inputPath });
      const fs = require('fs');
      fs.writeFileSync(outputPath, text.value || '', 'utf8');
      return { outputPath, outputSize: fs.statSync(outputPath).size };
    };
  }

  // 12. Spreadsheets
  if (src === 'csv' && tgt === 'xlsx') {
    return async ({ inputPath, outputPath }) => {
      return csvToXlsx(inputPath, outputPath);
    };
  }
  if (src === 'xlsx' && tgt === 'csv') {
    return async ({ inputPath, outputPath }) => {
      return xlsxToCsv(inputPath, outputPath);
    };
  }
  if (src === 'csv' && tgt === 'json') {
    return async ({ inputPath, outputPath }) => {
      return csvToJson(inputPath, outputPath);
    };
  }

  // 13. Audio & Video media conversions (FFmpeg)
  const audioFormats = ['wav', 'mp3', 'ogg'];
  const videoFormats = ['mp4', 'webm'];
  if (
    (audioFormats.includes(src) && audioFormats.includes(tgt)) ||
    (videoFormats.includes(src) && audioFormats.includes(tgt))
  ) {
    return async ({ inputPath, outputPath }) => {
      return convertMedia(inputPath, outputPath, tgt);
    };
  }

  throw new Error(`No converter found for pair ${src} -> ${tgt}`);
}

async function getSupportedMetadata() {
  const ffmpegOk = await checkFFmpegAvailability();
  const libreOfficeOk = await checkLibreOfficeAvailability();

  return {
    conversionMap: CONVERSION_MAP,
    categories: CATEGORIES,
    systemCapabilities: {
      ffmpegInstalled: !!ffmpegOk,
      libreOfficeInstalled: !!libreOfficeOk,
      sharpInstalled: true,
      pdfKitInstalled: true,
      excelJsInstalled: true
    }
  };
}

module.exports = {
  CONVERSION_MAP,
  CATEGORIES,
  getValidTargetFormats,
  isConversionSupported,
  getConversionHandler,
  getSupportedMetadata
};
