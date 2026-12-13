const express = require('express');
const router = express.Router();
const conversionController = require('../controllers/conversionController');

// Anonymous session-scoped recent conversion metadata
router.get('/recent', conversionController.getRecentHistory);

// Legacy alias /
router.get('/', conversionController.getRecentHistory);

module.exports = router;
