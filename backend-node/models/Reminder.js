const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema({
  reminderId: { type: String, unique: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  petId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: true },
  petName: { type: String, required: true },
  prescriptionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Prescription', required: true },
  medicineName: { type: String, required: true },
  dosage: { type: String, required: true },
  frequency: { type: String, required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  completed: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

reminderSchema.pre('save', async function(next) {
  if (this.isNew) {
    try {
      const lastReminder = await this.constructor.findOne({}, {}, { sort: { 'createdAt': -1 } });
      if (lastReminder && lastReminder.reminderId) {
        const lastId = lastReminder.reminderId;
        const numberPart = parseInt(lastId.replace('REM', ''), 10);
        const nextNumber = numberPart + 1;
        this.reminderId = `REM${nextNumber.toString().padStart(4, '0')}`;
      } else {
        this.reminderId = 'REM0001';
      }
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

module.exports = mongoose.model('Reminder', reminderSchema);
