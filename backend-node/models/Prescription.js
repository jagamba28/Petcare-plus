const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema({
  medicineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine' },
  medicineName: { type: String, required: true },
  dosage: { type: String, required: true },
  frequency: { type: String, required: true },
  duration: { type: String, required: true },
  quantity: { type: Number, required: true, default: 1 }
});

const prescriptionSchema = new mongoose.Schema({
  prescriptionId: { type: String, unique: true },
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  petId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: String, required: true },
  doctorName: { type: String, required: true },
  diagnosis: { type: String, required: true },
  medicines: [medicineSchema],
  notes: { type: String },
  createdAt: { type: Date, default: Date.now }
});

// Auto-generate prescriptionId
prescriptionSchema.pre('save', async function(next) {
  if (this.isNew) {
    try {
      const lastPrescription = await this.constructor.findOne({}, {}, { sort: { 'createdAt': -1 } });
      if (lastPrescription && lastPrescription.prescriptionId) {
        const lastId = lastPrescription.prescriptionId;
        const numberPart = parseInt(lastId.replace('PRES', ''), 10);
        const nextNumber = numberPart + 1;
        this.prescriptionId = `PRES${nextNumber.toString().padStart(4, '0')}`;
      } else {
        this.prescriptionId = 'PRES0001';
      }
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

module.exports = mongoose.model('Prescription', prescriptionSchema);
