const mongoose = require('mongoose');

const clinicLocationSchema = new mongoose.Schema({
  clinicName: { type: String, required: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  address: { type: String, required: true },
  pincode: { type: String, required: true },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ClinicLocation', clinicLocationSchema);
