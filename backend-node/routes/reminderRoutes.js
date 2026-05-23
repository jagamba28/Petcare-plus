const express = require('express');
const router = express.Router();
const { 
    createReminder, 
    getRemindersByOwner, 
    markCompleted,
    createBulkReminders
} = require('../controllers/reminderController');

router.post('/', createReminder);
router.post('/bulk', createBulkReminders);
router.get('/:ownerId', getRemindersByOwner);
router.put('/complete/:id', markCompleted);

module.exports = router;
