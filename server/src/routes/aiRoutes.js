const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const authMiddleware = require('../middleware/authMiddleware');

// Secure all AI scanner routes with JWT auth middleware
router.post('/scan', authMiddleware, aiController.scanResume);

module.exports = router;
