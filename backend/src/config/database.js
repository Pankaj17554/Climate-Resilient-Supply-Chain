import mongoose from 'mongoose';
import { setMongoReady, seedMongoIfEmpty } from '../services/dataStore.js';

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cropwise';
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    setMongoReady(true);
    await seedMongoIfEmpty();
    console.log('✅ Connected to MongoDB:', uri);
  } catch (err) {
    setMongoReady(false);
    console.warn('⚠️ MongoDB unavailable, running with local persistent fallback store:', err.message);
  }
}
