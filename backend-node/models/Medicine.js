const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema({
  medicineId: { type: String, unique: true },
  name: { type: String, required: true },
  category: { type: String, default: 'General' },
  unit: { type: String, default: 'Tablet' },
  expiryDate: { type: Date },
  description: { type: String },
  stock: { type: Number, default: 0 },
  price: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

// Auto-generate medicineId
medicineSchema.pre('save', async function(next) {
  if (this.isNew) {
    try {
      const last = await this.constructor.findOne({}, {}, { sort: { 'createdAt': -1 } });
      if (last && last.medicineId) {
        const lastId = last.medicineId;
        const numberPart = parseInt(lastId.replace('MED', ''), 10);
        const nextNumber = numberPart + 1;
        this.medicineId = `MED${nextNumber.toString().padStart(4, '0')}`;
      } else {
        this.medicineId = 'MED0001';
      }
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

module.exports = mongoose.model('Medicine', medicineSchema);
