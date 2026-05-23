const ScheduleOverride = require('../models/ScheduleOverride');

exports.createOrUpdateOverride = async (req, res) => {
    try {
        const { doctorId, date } = req.body;
        
        let override = await ScheduleOverride.findOne({ doctorId, date });
        
        if (override) {
            // Update
            if (req.body.isDoctorAvailable !== undefined) override.isDoctorAvailable = req.body.isDoctorAvailable;
            if (req.body.scheduleBlocks) override.scheduleBlocks = req.body.scheduleBlocks;
            await override.save();
        } else {
            // Create
            override = new ScheduleOverride(req.body);
            await override.save();
        }
        
        res.status(200).json({ success: true, data: override });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getOverridesByDate = async (req, res) => {
    try {
        const { date } = req.params;
        const overrides = await ScheduleOverride.find({ date });
        res.status(200).json({ success: true, data: overrides });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getOverrideForDoctor = async (req, res) => {
    try {
        const { doctorId, date } = req.params;
        const override = await ScheduleOverride.findOne({ doctorId, date });
        if (!override) return res.status(404).json({ success: false, message: 'No override found' });
        res.status(200).json({ success: true, data: override });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteOverride = async (req, res) => {
    try {
        await ScheduleOverride.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true, message: 'Override deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
