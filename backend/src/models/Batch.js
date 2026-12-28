import mongoose from 'mongoose';

const batchSchema = new mongoose.Schema(
  {
    batchId: { type: String, required: true, unique: true },
    farmerUserId: { type: String, required: true, index: true },
    farmerName: { type: String, required: true },
    itemId: { type: String, required: true },
    itemName: { type: String, required: true },
    category: { type: String, enum: ['vegetable', 'fruit', 'field_crop'], required: true },
    quantityKg: { type: Number, required: true, min: 0 },
    pricePerKg: { type: Number, required: true, min: 0 },
    storageType: { type: String, enum: ['Open', 'Godown', 'Cold Storage'], default: 'Godown' },
    storageDays: { type: Number, default: 3, min: 0, max: 14 },
    grade: { type: String, enum: ['A', 'B', 'C'], default: 'A' },
    gradeMult: { type: Number, default: 1.0 },
    deliveryAvailable: { type: Boolean, default: true },
    deliveryFee: { type: Number, default: 120 },
    distanceKm: { type: Number, default: 4.5 },
    locationName: { type: String, required: true },
    coordinates: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lon, lat]
    },
    spoilagePct: { type: Number, default: 8.5 },
    recommendation: { type: String, default: 'SELL NOW' },
    passportHash: { type: String, default: '' },
    telemetry: { type: [mongoose.Schema.Types.Mixed], default: [] },
    status: { type: String, enum: ['active', 'sold', 'rescued'], default: 'active' },
  },
  { timestamps: true }
);

batchSchema.index({ coordinates: '2dsphere' });

export default mongoose.model('Batch', batchSchema);
