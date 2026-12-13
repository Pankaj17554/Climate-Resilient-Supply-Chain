import mongoose from 'mongoose';

const quoteSchema = new mongoose.Schema(
  {
    quoteId: { type: String, required: true, unique: true },
    batchId: { type: String, default: '' },
    farmerUserId: { type: String, required: true },
    farmerName: { type: String, required: true },
    buyerUserId: { type: String, required: true },
    buyerName: { type: String, required: true },
    itemId: { type: String, required: true },
    itemName: { type: String, required: true },
    quantityKg: { type: Number, required: true, min: 1 },
    offeredPricePerKg: { type: Number, required: true, min: 1 },
    deliveryRequested: { type: Boolean, default: true },
    deliveryFee: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    initiatedBy: { type: String, enum: ['farmer', 'buyer'], default: 'farmer' },
    status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
    locationName: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Quote', quoteSchema);
