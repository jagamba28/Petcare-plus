const express = require('express');
const router = express.Router();
const scheduleOverrideController = require('../controllers/scheduleOverrideController');

// Create or update an override for a doctor on a specific date
router.post('/', scheduleOverrideController.createOrUpdateOverride);

// Get all overrides for a specific date
router.get('/date/:date', scheduleOverrideController.getOverridesByDate);

// Get override for a doctor on a specific date
router.get('/:doctorId/:date', scheduleOverrideController.getOverrideForDoctor);

// Delete an override
router.delete('/:id', scheduleOverrideController.deleteOverride);

module.exports = router;
