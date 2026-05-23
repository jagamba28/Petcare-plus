const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  doctorId: {
    type: String,
    unique: true
  },
  doctorName: {
    type: String,
    required: true
  },
  qualification: {
    type: String,
    required: true
  },
  specialization: {
    type: String,
    required: true
  },
  experience: {
    type: String,
    required: true
  },
  clinicVisitFee: {
    type: Number,
    required: true,
    default: 500
  },
  homeVisitFee: {
    type: Number,
    required: true,
    default: 1000
  },
  status: {
    type: String,
    enum: ['Available', 'Unavailable', 'On Leave'],
    default: 'Available'
  },
  unavailableDates: {
    type: [String], // format: YYYY-MM-DD
    default: []
  },
  // Kept to avoid breaking older schemas/queries, though mostly deprecated by Schedule blocks
  availableDays: {
    type: [String],
    default: []
  },
  availableTimeSlots: {
    type: [String],
    default: []
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Auto-generate doctorId
doctorSchema.pre('save', async function(next) {
  if (this.isNew) {
    try {
      const lastDoc = await this.constructor.findOne({}, {}, { sort: { 'createdAt': -1 } });
      if (lastDoc && lastDoc.doctorId) {
        const lastId = lastDoc.doctorId;
        const numberPart = parseInt(lastId.replace('DOC', ''), 10);
        const nextNumber = numberPart + 1;
        this.doctorId = `DOC${nextNumber.toString().padStart(4, '0')}`;
      } else {
        this.doctorId = 'DOC0001';
      }
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

module.exports = mongoose.model('Doctor', doctorSchema);
