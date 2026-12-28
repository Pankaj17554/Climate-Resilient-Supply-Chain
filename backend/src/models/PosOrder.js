import mongoose from 'mongoose';

const posOrderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true },
    buyerUserId: { type: String, required: true },
    buyerName: { type: String, required: true },
    items: [
      {
        batchId: String,
        farmerUserId: String,
        farmerName: String,
        itemId: String,
        itemName: String,
        quantityKg: Number,
        pricePerKg: Number,
        deliverySelected: Boolean,
        deliveryFee: Number,
        lineSubtotal: Number,
      },
    ],
    produceSubtotal: { type: Number, required: true },
    deliveryCharges: { type: Number, default: 0 },
    packagingFee: { type: Number, default: 0 },
    handlingFee: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true },
    locationName: { type: String, default: '' },
    escrowStatus: { type: String, enum: ['held', 'released'], default: 'released' },
    deliveryOtp: { type: String, default: null },
    deliveredAt: { type: String, default: null },
    status: { type: String, enum: ['completed', 'settled'], default: 'completed' },
  },
  { timestamps: true }
);

export default mongoose.model('PosOrder', posOrderSchema);
