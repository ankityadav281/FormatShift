const express = require('express');
const router = express.Router();
const conversionController = require('../controllers/conversionController');
const { upload } = require('../middleware/uploadMiddleware');
const { uploadLimiter, conversionLimiter } = require('../middleware/rateLimitMiddleware');

// 1. Get all supported conversion pairs and system info
router.get('/supported', conversionController.getSupportedConversions);

// 2. Upload and validate file with upload rate limiter
router.post('/upload', uploadLimiter, upload.single('file'), conversionController.uploadFile);

// 3. Process conversion with conversion quota limiter
router.post('/convert', conversionLimiter, conversionController.convertFile);

// 4. Real-time conversion job status
router.get('/:id/status', conversionController.getConversionStatus);

// 5. Secure file download
router.get('/:id/download', conversionController.downloadConvertedFile);

// 6. Inline file preview / viewing before download
router.get('/:id/view', conversionController.viewConvertedFile);

// 7. Delete / cancel conversion and associated temporary storage
router.delete('/:id', conversionController.deleteConversion);

module.exports = router;
