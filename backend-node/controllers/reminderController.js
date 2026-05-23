const Reminder = require('../models/Reminder');

exports.createReminder = async (req, res) => {
    try {
        const reminder = new Reminder(req.body);
        await reminder.save();
        res.status(201).json({ success: true, data: reminder });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getRemindersByOwner = async (req, res) => {
    try {
        const reminders = await Reminder.find({ ownerId: req.params.ownerId }).sort({ date: 1, time: 1 });
        res.status(200).json({ success: true, data: reminders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.markCompleted = async (req, res) => {
    try {
        const reminder = await Reminder.findByIdAndUpdate(
            req.params.id,
            { completed: true },
            { new: true, runValidators: true }
        );
        if (!reminder) {
            return res.status(404).json({ success: false, message: 'Reminder not found' });
        }
        res.status(200).json({ success: true, data: reminder });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createBulkReminders = async (req, res) => {
    try {
        const { reminders } = req.body;
        if (!reminders || !Array.isArray(reminders)) {
            return res.status(400).json({ success: false, message: 'Invalid reminders array' });
        }

        const insertedReminders = await Reminder.insertMany(reminders);
        res.status(201).json({ success: true, data: insertedReminders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
