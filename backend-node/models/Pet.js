const mongoose = require('mongoose');

const petSchema = new mongoose.Schema({
  petId: {
    type: String,
    unique: true,
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  petName: {
    type: String,
    required: [true, 'Please add a pet name'],
  },
  breed: {
    type: String,
    required: [true, 'Please add a breed'],
  },
  ageYears: {
    type: Number,
    required: [true, 'Please add the pet age in years'],
  },
  ageMonths: {
    type: Number,
    required: [true, 'Please add the pet age in months'],
  },
  weight: {
    type: Number,
    required: [true, 'Please add the pet weight'],
  },
  allergies: {
    type: String,
    default: 'None',
  },
  profileImage: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Pet', petSchema);
