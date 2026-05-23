const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingId: { type: String, unique: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  petId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: true },
  petName: { type: String, required: true },
  bookingType: { type: String, enum: ['home visit', 'clinic visit', 'Home Visit', 'Clinic Visit'], required: true },
  doctorId: { type: String, required: true },
  doctorName: { type: String, required: true },
  bookingDate: { type: String, required: true },
  bookingTime: { type: String, required: true },
  symptoms: { type: String, required: true },
  // Manual address fields for Home Visit
  houseFlat: { type: String, default: '' },
  area: { type: String, default: '' },
  landmark: { type: String, default: '' },
  city: { type: String, default: '' },
  state: { type: String, default: '' },
  pincode: { type: String, default: '' },
  addressText: { type: String, default: '' }, // fallback full address
  phoneNumber: { type: String, default: '' },
  paymentMethod: { type: String, enum: ['UPI', 'Net Banking', 'Card'], default: 'UPI' },
  paymentStatus: { type: String, enum: ['Paid', 'Pending'], default: 'Pending' },
  bookingStatus: { type: String, enum: ['Upcoming', 'Confirmed', 'Completed', 'Cancelled', 'Rescheduled'], default: 'Upcoming' },
  isEmergency: { type: Boolean, default: false },
  latitude: { type: Number },
  longitude: { type: Number },
  refundStatus: { type: String, enum: ['None', 'Pending', 'Processed'], default: 'None' },
  createdAt: { type: Date, default: Date.now }
});

// Auto-generate bookingId like BOOK0001
bookingSchema.pre('save', async function (next) {
  if (this.isNew) {
    try {
      const lastBooking = await this.constructor.findOne({}, {}, { sort: { createdAt: -1 } });
      if (lastBooking && lastBooking.bookingId) {
        const numberPart = parseInt(lastBooking.bookingId.replace('BOOK', ''), 10);
        const nextNumber = numberPart + 1;
        this.bookingId = `BOOK${nextNumber.toString().padStart(4, '0')}`;
      } else {
        this.bookingId = 'BOOK0001';
      }
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

module.exports = mongoose.model('Booking', bookingSchema);
