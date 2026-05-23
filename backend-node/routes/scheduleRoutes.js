const express = require('express');
const router = express.Router();
const { createSchedule, getSchedulesByDoctor, updateSchedule, deleteSchedule, getAllSchedules, getUnifiedSchedule } = require('../controllers/scheduleController');

router.post('/', createSchedule);
router.get('/all', getAllSchedules);
router.get('/unified/:doctorId', getUnifiedSchedule);
router.get('/:doctorId', getSchedulesByDoctor);
router.put('/:id', updateSchedule);
router.delete('/:id', deleteSchedule);

module.exports = router;
