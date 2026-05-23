const Schedule = require('../models/Schedule');
const ScheduleOverride = require('../models/ScheduleOverride');
const Doctor = require('../models/Doctor');

exports.createSchedule = async (req, res) => {
    try {
        const { doctorId } = req.body;
        const day = 'Everyday';
        
        // Ensure only one schedule document per doctor exists (since day is fixed)
        const existing = await Schedule.findOne({ doctorId, day });
        if (existing) {
            return res.status(400).json({ success: false, message: `Schedule already exists for ${day}. Please edit it instead.` });
        }

        const schedule = new Schedule({ doctorId, day, ...req.body });
        await schedule.save();
        res.status(201).json({ success: true, data: schedule });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getSchedulesByDoctor = async (req, res) => {
    try {
        const schedules = await Schedule.find({ doctorId: req.params.doctorId });
        res.status(200).json({ success: true, data: schedules });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getAllSchedules = async (req, res) => {
    try {
        const schedules = await Schedule.find();
        res.status(200).json({ success: true, data: schedules });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getUnifiedSchedule = async (req, res) => {
    try {
        const { doctorId } = req.params;
        const { date } = req.query; // e.g. "2026-05-28"
        if (!date) return res.status(400).json({ success: false, message: 'Date query param is required' });

        // Step 1: Check for Override
        const override = await ScheduleOverride.findOne({ doctorId, date });
        if (override) {
            return res.status(200).json({ success: true, data: override, source: 'override' });
        }

        // Step 2: Check Doctor's unavailableDates array (legacy block)
        const doctor = await Doctor.findById(doctorId);
        if (doctor && doctor.unavailableDates && doctor.unavailableDates.includes(date)) {
            return res.status(200).json({ success: true, data: { doctorId, date, isDoctorAvailable: false, scheduleBlocks: [] }, source: 'legacy_unavailable' });
        }

        // Step 3: Fetch Master Daily Schedule
        const dateObj = new Date(date);
        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        const dayOfWeek = days[dateObj.getDay()];
        
        const masterSchedule = await Schedule.findOne({ doctorId, day: 'Everyday' });
        if (masterSchedule) {
            const returnedSchedule = { ...masterSchedule.toObject(), day: dayOfWeek };
            return res.status(200).json({ success: true, data: returnedSchedule, source: 'master' });
        }

        // Default empty
        res.status(200).json({ success: true, data: { doctorId, date, day: dayOfWeek, isDoctorAvailable: true, scheduleBlocks: [] }, source: 'none' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateSchedule = async (req, res) => {
    try {
        const schedule = await Schedule.findById(req.params.id);
        if (!schedule) return res.status(404).json({ success: false, message: 'Schedule not found' });
        
        // Update fields manually to ensure pre('save') hooks run for new blocks
        if (req.body.isDoctorAvailable !== undefined) schedule.isDoctorAvailable = req.body.isDoctorAvailable;
        if (req.body.scheduleBlocks) schedule.scheduleBlocks = req.body.scheduleBlocks;
        
        await schedule.save();
        
        res.status(200).json({ success: true, data: schedule });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteSchedule = async (req, res) => {
    try {
        await Schedule.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true, message: 'Schedule deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
