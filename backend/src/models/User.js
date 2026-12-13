import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, trim: true, uppercase: true },
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['farmer', 'buyer', 'admin'], required: true },
    status: { type: String, enum: ['verified', 'pending', 'suspended'], default: 'verified' },
    buyerType: { type: String, default: '' },
    phone: { type: String, default: '' },
    locationName: { type: String, default: 'Nashik, Maharashtra' },
    coordinates: {
      lat: { type: Number, default: 19.9975 },
      lon: { type: Number, default: 73.7898 },
    },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
