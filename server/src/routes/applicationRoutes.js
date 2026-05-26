const express = require('express');
const router = express.Router();
const applicationController = require('../controllers/applicationController');
const authMiddleware = require('../middleware/authMiddleware');

// Secure all application routes with JWT auth middleware
router.use(authMiddleware);

router.get('/', applicationController.getAllApplications);
router.post('/', applicationController.createApplication);
router.put('/reorder', applicationController.reorderApplications);
router.put('/:id', applicationController.updateApplication);
router.delete('/:id', applicationController.deleteApplication);

module.exports = router;
