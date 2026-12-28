import mongoose from 'mongoose';

const demandAlertSchema = new mongoose.Schema(
  {
    alertId: { type: String, required: true, unique: true },
    buyerUserId: { type: String, required: true },
    buyerName: { type: String, required: true },
    buyerType: { type: String, default: 'Hotel / Wholesale' },
    itemId: { type: String, required: true },
    itemName: { type: String, required: true },
    quantityKg: { type: Number, required: true, min: 1 },
    targetPricePerKg: { type: Number, required: true, min: 1 },
    locationName: { type: String, required: true },
    coordinates: {
      lat: { type: Number, default: 19.9975 },
      lon: { type: Number, default: 73.7898 },
    },
    status: { type: String, enum: ['open', 'partial', 'supplied', 'closed'], default: 'open' },
    fulfilledKg: { type: Number, default: 0 },
    contributions: { type: [mongoose.Schema.Types.Mixed], default: [] },
    suppliedByUserId: { type: String, default: null },
    suppliedByName: { type: String, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('DemandAlert', demandAlertSchema);
