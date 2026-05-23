const mongoose = require('mongoose');

const scheduleBlockSchema = new mongoose.Schema({
  blockId: { type: String, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  bookingType: { type: String, enum: ['Clinic Visit', 'Home Visit'], required: true },
  isAvailable: { type: Boolean, default: true },
  isBooked: { type: Boolean, default: false }
});

const scheduleOverrideSchema = new mongoose.Schema({
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  doctorName: { type: String, required: true },
  date: { type: String, required: true }, // Format: YYYY-MM-DD
  isDoctorAvailable: { type: Boolean, default: true },
  scheduleBlocks: { type: [scheduleBlockSchema], default: [] },
  createdAt: { type: Date, default: Date.now }
});

scheduleOverrideSchema.pre('validate', async function(next) {
  if (this.scheduleBlocks && this.scheduleBlocks.length > 0) {
    this.scheduleBlocks.forEach((block, index) => {
      if (!block.blockId) {
        block.blockId = `OVR_BLK${Date.now()}${index}`;
      }
    });
  }
  next();
});

// Ensure a doctor can only have one override per specific date
scheduleOverrideSchema.index({ doctorId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('ScheduleOverride', scheduleOverrideSchema);
