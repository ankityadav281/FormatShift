const express = require('express');
const router = express.Router();
const { checkFFmpegAvailability } = require('../converters/audioConverter');
const { checkLibreOfficeAvailability } = require('../converters/documentConverter');
const db = require('../config/database');

/**
 * GET /api/health
 * Returns service health and engine capabilities without exposing secrets or paths
 */
router.get('/', async (req, res) => {
  const [ffmpegInstalled, libreOfficeInstalled] = await Promise.all([
    checkFFmpegAvailability(),
    checkLibreOfficeAvailability()
  ]);

  res.json({
    status: 'healthy',
    service: 'FormatShift Universal Converter API',
    anonymousOnly: true,
    engines: {
      imageEngine: 'Sharp (Hardware accelerated)',
      pdfEngine: 'PDFKit & pdf-lib',
      spreadsheetEngine: 'ExcelJS',
      mediaEngine: ffmpegInstalled ? 'FFmpeg (Available)' : 'FFmpeg (Unavailable)',
      officeEngine: libreOfficeInstalled ? 'LibreOffice (Available)' : 'Pure JavaScript'
    },
    database: db.getIsConnected() ? 'MySQL Connected' : 'Resilient In-Memory',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;

