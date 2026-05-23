const mongoose = require('mongoose');

const scheduleBlockSchema = new mongoose.Schema({
  blockId: { type: String, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  bookingType: { type: String, enum: ['Clinic Visit', 'Home Visit'], required: true },
  isAvailable: { type: Boolean, default: true },
  isBooked: { type: Boolean, default: false } // Managed dynamically at runtime
});

const scheduleSchema = new mongoose.Schema({
  scheduleId: { type: String, unique: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  doctorName: { type: String, required: true },
  day: { type: String, required: true }, // e.g. "Monday"
  isDoctorAvailable: { type: Boolean, default: true },
  scheduleBlocks: { type: [scheduleBlockSchema], default: [] },
  createdAt: { type: Date, default: Date.now }
});

// Auto-assign default day if not provided
scheduleSchema.pre('validate', function(next) {
  if (!this.day) {
    this.day = 'Everyday';
  }
  next();
});

scheduleSchema.pre('validate', function(next) {
  // Generate blockId for each schedule block if missing
  this.scheduleBlocks.forEach((block, idx) => {
    if (!block.blockId) {
      block.blockId = `BLK${(idx + 1).toString().padStart(4, '0')}`;
    }
  });
  next();
});

scheduleSchema.pre('save', async function(next) {
  // Auto-generate scheduleId for new schedules
  if (this.isNew) {
    try {
      const last = await this.constructor.findOne({}, {}, { sort: { 'createdAt': -1 } });
      if (last && last.scheduleId) {
        const lastId = last.scheduleId;
        const numberPart = parseInt(lastId.replace('SCH', ''), 10);
        const nextNumber = numberPart + 1;
        this.scheduleId = `SCH${nextNumber.toString().padStart(4, '0')}`;
      } else {
        this.scheduleId = 'SCH0001';
      }
    } catch (error) {
      return next(error);
    }
  }

  // Ensure each schedule block has a unique blockId
  this.scheduleBlocks.forEach((block, idx) => {
    if (!block.blockId) {
      // Simple incremental ID per schedule, zero‑padded to 4 digits
      block.blockId = `BLK${(idx + 1).toString().padStart(4, '0')}`;
    }
  });

  next();
});

module.exports = mongoose.model('Schedule', scheduleSchema);
