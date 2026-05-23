const mongoose = require('mongoose');

const orderedMedicineSchema = new mongoose.Schema({
  medicineName: { type: String, required: true },
  quantity: { type: Number, required: true },
  price: { type: Number, required: true }
});

const orderSchema = new mongoose.Schema({
  orderId: { type: String, unique: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  petId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: true },
  prescriptionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Prescription' },
  medicines: [orderedMedicineSchema],
  totalPrice: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['Online Payment', 'Cash On Delivery'], required: true },
  paymentStatus: { type: String, enum: ['Paid', 'Pending'], required: true },
  deliveryStatus: { type: String, enum: ['Processing', 'Shipped', 'Delivered'], default: 'Processing' },
  orderDate: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

// Auto-generate orderId
orderSchema.pre('save', async function(next) {
  if (this.isNew) {
    try {
      const lastOrder = await this.constructor.findOne({}, {}, { sort: { 'createdAt': -1 } });
      if (lastOrder && lastOrder.orderId) {
        const lastId = lastOrder.orderId;
        const numberPart = parseInt(lastId.replace('ORD', ''), 10);
        const nextNumber = numberPart + 1;
        this.orderId = `ORD${nextNumber.toString().padStart(4, '0')}`;
      } else {
        this.orderId = 'ORD0001';
      }
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

module.exports = mongoose.model('Order', orderSchema);
