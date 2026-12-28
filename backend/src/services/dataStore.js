import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import Batch from '../models/Batch.js';
import DemandAlert from '../models/DemandAlert.js';
import Quote from '../models/Quote.js';
import PosOrder from '../models/PosOrder.js';
import Transaction from '../models/Transaction.js';
import { hashPassword } from './passwordUtils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FALLBACK_FILE = path.join(__dirname, '../../data/fallback-store.json');

let useMongo = false;

export const setMongoReady = (ready) => {
  useMongo = Boolean(ready);
};

export const isMongoReady = () => useMongo;

export const SEED_USERS = [
  {
    userId: 'FARM-101',
    username: 'ramesh',
    passwordHash: hashPassword('farmer123'),
    name: 'Ramesh Patil',
    role: 'farmer',
    status: 'verified',
    phone: '+91 98230 11201',
    locationName: 'Nashik, Maharashtra',
    coordinates: { lat: 19.9975, lon: 73.7898 },
  },
  {
    userId: 'FARM-102',
    username: 'sunita',
    passwordHash: hashPassword('farmer123'),
    name: 'Sunita Deshmukh',
    role: 'farmer',
    status: 'verified',
    phone: '+91 98230 11202',
    locationName: 'Pune, Maharashtra',
    coordinates: { lat: 18.5204, lon: 73.8567 },
  },
  {
    userId: 'BUY-201',
    username: 'mehfil',
    passwordHash: hashPassword('buyer123'),
    name: 'Hotel Mehfil Inn',
    role: 'buyer',
    buyerType: 'Hotel & Restaurant',
    status: 'verified',
    phone: '+91 98230 22101',
    locationName: 'Nashik, Maharashtra',
    coordinates: { lat: 20.0059, lon: 73.7798 },
  },
  {
    userId: 'BUY-202',
    username: 'dmart',
    passwordHash: hashPassword('buyer123'),
    name: 'D-Mart Fresh Hub',
    role: 'buyer',
    buyerType: 'Supermarket & Mall',
    status: 'verified',
    phone: '+91 98230 22102',
    locationName: 'Nashik, Maharashtra',
    coordinates: { lat: 19.9882, lon: 73.7991 },
  },
  {
    userId: 'ADM-001',
    username: 'admin',
    passwordHash: hashPassword('admin123'),
    name: 'Admin Controller',
    role: 'admin',
    status: 'verified',
    phone: '+91 98230 00001',
    locationName: 'Central Ops Hub',
    coordinates: { lat: 19.9975, lon: 73.7898 },
  },
];

export const SEED_BATCHES = [
  {
    batchId: 'BCH-1001',
    farmerUserId: 'FARM-101',
    farmerName: 'Ramesh Patil',
    itemId: 'tomato',
    itemName: 'Tomato',
    category: 'vegetable',
    quantityKg: 850,
    pricePerKg: 28,
    storageType: 'Open',
    storageDays: 3,
    grade: 'A',
    gradeMult: 1.0,
    deliveryAvailable: true,
    deliveryFee: 180,
    distanceKm: 3.4,
    locationName: 'Nashik, Maharashtra',
    coordinates: { type: 'Point', coordinates: [73.7898, 19.9975] },
    spoilagePct: 24.5,
    recommendation: 'SELL NOW',
    status: 'active',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    batchId: 'BCH-1002',
    farmerUserId: 'FARM-101',
    farmerName: 'Ramesh Patil',
    itemId: 'onion',
    itemName: 'Onion',
    category: 'vegetable',
    quantityKg: 1400,
    pricePerKg: 32,
    storageType: 'Godown',
    storageDays: 5,
    grade: 'A',
    gradeMult: 1.0,
    deliveryAvailable: true,
    deliveryFee: 240,
    distanceKm: 4.1,
    locationName: 'Nashik, Maharashtra',
    coordinates: { type: 'Point', coordinates: [73.812, 20.011] },
    spoilagePct: 11.2,
    recommendation: 'SELL 50% / STORE 50%',
    status: 'active',
    createdAt: new Date(Date.now() - 86400000 * 1.5).toISOString(),
  },
  {
    batchId: 'BCH-1003',
    farmerUserId: 'FARM-102',
    farmerName: 'Sunita Deshmukh',
    itemId: 'mango',
    itemName: 'Mango',
    category: 'fruit',
    quantityKg: 600,
    pricePerKg: 78,
    storageType: 'Cold Storage',
    storageDays: 2,
    grade: 'A',
    gradeMult: 1.0,
    deliveryAvailable: true,
    deliveryFee: 220,
    distanceKm: 6.8,
    locationName: 'Pune, Maharashtra',
    coordinates: { type: 'Point', coordinates: [73.8567, 18.5204] },
    spoilagePct: 6.4,
    recommendation: 'STORE',
    status: 'active',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    batchId: 'BCH-1004',
    farmerUserId: 'FARM-102',
    farmerName: 'Sunita Deshmukh',
    itemId: 'spinach',
    itemName: 'Spinach',
    category: 'vegetable',
    quantityKg: 240,
    pricePerKg: 22,
    storageType: 'Open',
    storageDays: 2,
    grade: 'B',
    gradeMult: 1.35,
    deliveryAvailable: false,
    deliveryFee: 0,
    distanceKm: 5.2,
    locationName: 'Pune, Maharashtra',
    coordinates: { type: 'Point', coordinates: [73.841, 18.532] },
    spoilagePct: 31.8,
    recommendation: 'SELL NOW',
    status: 'active',
    createdAt: new Date(Date.now() - 3600000 * 14).toISOString(),
  },
  {
    batchId: 'BCH-1005',
    farmerUserId: 'FARM-101',
    farmerName: 'Ramesh Patil',
    itemId: 'grapes',
    itemName: 'Grapes',
    category: 'fruit',
    quantityKg: 480,
    pricePerKg: 64,
    storageType: 'Cold Storage',
    storageDays: 4,
    grade: 'A',
    gradeMult: 1.0,
    deliveryAvailable: true,
    deliveryFee: 150,
    distanceKm: 2.9,
    locationName: 'Nashik, Maharashtra',
    coordinates: { type: 'Point', coordinates: [73.775, 19.988] },
    spoilagePct: 9.1,
    recommendation: 'SELL 50% / STORE 50%',
    status: 'active',
    createdAt: new Date(Date.now() - 3600000 * 10).toISOString(),
  },
  {
    batchId: 'BCH-1006',
    farmerUserId: 'FARM-102',
    farmerName: 'Sunita Deshmukh',
    itemId: 'soybean',
    itemName: 'Soybean',
    category: 'field_crop',
    quantityKg: 2200,
    pricePerKg: 48,
    storageType: 'Godown',
    storageDays: 6,
    grade: 'A',
    gradeMult: 1.0,
    deliveryAvailable: true,
    deliveryFee: 350,
    distanceKm: 8.5,
    locationName: 'Pune, Maharashtra',
    coordinates: { type: 'Point', coordinates: [73.872, 18.508] },
    spoilagePct: 3.2,
    recommendation: 'STORE',
    status: 'active',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
];

export const SEED_ALERTS = [
  {
    alertId: 'ALT-301',
    buyerUserId: 'BUY-201',
    buyerName: 'Hotel Mehfil Inn',
    buyerType: 'Hotel',
    itemId: 'tomato',
    itemName: 'Tomato',
    quantityKg: 180,
    targetPricePerKg: 30,
    locationName: 'Nashik, Maharashtra',
    coordinates: { lat: 20.0059, lon: 73.7798 },
    status: 'open',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
  {
    alertId: 'ALT-302',
    buyerUserId: 'BUY-202',
    buyerName: 'D-Mart Fresh Hub',
    buyerType: 'Mall & Supermarket',
    itemId: 'onion',
    itemName: 'Onion',
    quantityKg: 400,
    targetPricePerKg: 33,
    locationName: 'Nashik, Maharashtra',
    coordinates: { lat: 19.9882, lon: 73.7991 },
    status: 'open',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    alertId: 'ALT-303',
    buyerUserId: 'BUY-201',
    buyerName: 'Hotel Mehfil Inn',
    buyerType: 'Hotel',
    itemId: 'okra',
    itemName: 'Okra (Bhindi)',
    quantityKg: 90,
    targetPricePerKg: 38,
    locationName: 'Nashik, Maharashtra',
    coordinates: { lat: 20.0059, lon: 73.7798 },
    status: 'open',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
];

export const SEED_QUOTES = [
  {
    quoteId: 'QOT-401',
    batchId: 'BCH-1002',
    farmerUserId: 'FARM-101',
    farmerName: 'Ramesh Patil',
    buyerUserId: 'BUY-202',
    buyerName: 'D-Mart Fresh Hub',
    itemId: 'onion',
    itemName: 'Onion',
    quantityKg: 300,
    offeredPricePerKg: 31,
    deliveryRequested: true,
    deliveryFee: 180,
    totalAmount: 9480,
    initiatedBy: 'farmer',
    status: 'pending',
    locationName: 'Nashik, Maharashtra',
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
  },
  {
    quoteId: 'QOT-402',
    batchId: 'BCH-1003',
    farmerUserId: 'FARM-102',
    farmerName: 'Sunita Deshmukh',
    buyerUserId: 'BUY-201',
    buyerName: 'Hotel Mehfil Inn',
    itemId: 'mango',
    itemName: 'Mango',
    quantityKg: 100,
    offeredPricePerKg: 76,
    deliveryRequested: true,
    deliveryFee: 200,
    totalAmount: 7800,
    initiatedBy: 'farmer',
    status: 'accepted',
    locationName: 'Pune, Maharashtra',
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
  },
];

export const SEED_ORDERS = [
  {
    orderId: 'POS-501',
    buyerUserId: 'BUY-201',
    buyerName: 'Hotel Mehfil Inn',
    items: [
      {
        batchId: 'BCH-1001',
        farmerUserId: 'FARM-101',
        farmerName: 'Ramesh Patil',
        itemId: 'tomato',
        itemName: 'Tomato',
        quantityKg: 120,
        pricePerKg: 28,
        deliverySelected: true,
        deliveryFee: 180,
        lineSubtotal: 3360,
      },
    ],
    produceSubtotal: 3360,
    deliveryCharges: 180,
    packagingFee: 240,
    handlingFee: 50.4,
    grandTotal: 3830.4,
    locationName: 'Nashik, Maharashtra',
    status: 'completed',
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
];

export const SEED_TRANSACTIONS = [
  {
    txId: 'TXN-9001',
    type: 'pos_order',
    sellerUserId: 'FARM-101',
    sellerName: 'Ramesh Patil',
    buyerUserId: 'BUY-201',
    buyerName: 'Hotel Mehfil Inn',
    itemName: 'Tomato',
    quantityKg: 120,
    amountInr: 3830.4,
    status: 'completed',
    locationName: 'Nashik, Maharashtra',
    summary: 'POS Checkout (incl. ₹180 delivery, ₹240 crate fee, 1.5% handling)',
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
  {
    txId: 'TXN-9002',
    type: 'quote_accepted',
    sellerUserId: 'FARM-102',
    sellerName: 'Sunita Deshmukh',
    buyerUserId: 'BUY-201',
    buyerName: 'Hotel Mehfil Inn',
    itemName: 'Mango',
    quantityKg: 100,
    amountInr: 7800,
    status: 'settled',
    locationName: 'Pune, Maharashtra',
    summary: 'Direct farm-to-hotel quote accepted (100 kg @ ₹76/kg + delivery)',
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
  },
];

// In-memory / JSON fallback state
let memStore = {
  users: [...SEED_USERS],
  batches: [...SEED_BATCHES],
  alerts: [...SEED_ALERTS],
  quotes: [...SEED_QUOTES],
  orders: [...SEED_ORDERS],
  transactions: [...SEED_TRANSACTIONS],
  recurringOrders: [],
  advisories: [],
};

function loadFallbackStore() {
  try {
    if (fs.existsSync(FALLBACK_FILE)) {
      const raw = fs.readFileSync(FALLBACK_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && parsed.users.length > 0) {
        const hydratedUsers = parsed.users.map((u) => {
          const seed = SEED_USERS.find((s) => s.userId === u.userId);
          return {
            ...u,
            username: u.username || seed?.username || u.userId.toLowerCase(),
            passwordHash: u.passwordHash || seed?.passwordHash || hashPassword('cropwise123'),
          };
        });
        memStore = {
          users: hydratedUsers,
          batches: parsed.batches || [...SEED_BATCHES],
          alerts: parsed.alerts || [...SEED_ALERTS],
          quotes: parsed.quotes || [...SEED_QUOTES],
          orders: parsed.orders || [...SEED_ORDERS],
          transactions: parsed.transactions || [...SEED_TRANSACTIONS],
          recurringOrders: parsed.recurringOrders || [],
          advisories: parsed.advisories || [],
        };
      }
    } else {
      persistFallbackStore();
    }
  } catch (err) {
    console.warn('Fallback store load warning:', err.message);
  }
}

function persistFallbackStore() {
  try {
    fs.mkdirSync(path.dirname(FALLBACK_FILE), { recursive: true });
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(memStore, null, 2));
  } catch (err) {
    console.warn('Fallback store persist warning:', err.message);
  }
}

loadFallbackStore();

export async function seedMongoIfEmpty() {
  if (!useMongo) return;
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    await User.insertMany(SEED_USERS);
  } else {
    // Backfill username and passwordHash for any existing seeded or legacy accounts
    for (const seed of SEED_USERS) {
      await User.updateOne(
        {
          userId: seed.userId,
          $or: [{ username: { $exists: false } }, { username: null }, { passwordHash: { $exists: false } }],
        },
        { $set: { username: seed.username, passwordHash: seed.passwordHash } }
      );
    }
    const legacyUsers = await User.find({
      $or: [{ username: { $exists: false } }, { username: null }, { passwordHash: { $exists: false } }],
    }).lean();
    for (const u of legacyUsers) {
      const baseUsername = (u.name || u.userId).toLowerCase().replace(/[^a-z0-9]/g, '') || u.userId.toLowerCase();
      await User.updateOne(
        { _id: u._id },
        {
          $set: {
            username: u.username || baseUsername,
            passwordHash: u.passwordHash || hashPassword('cropwise123'),
          },
        }
      );
    }
  }
  const batchCount = await Batch.countDocuments();
  if (batchCount === 0) await Batch.insertMany(SEED_BATCHES);
  const alertCount = await DemandAlert.countDocuments();
  if (alertCount === 0) await DemandAlert.insertMany(SEED_ALERTS);
  const quoteCount = await Quote.countDocuments();
  if (quoteCount === 0) await Quote.insertMany(SEED_QUOTES);
  const orderCount = await PosOrder.countDocuments();
  if (orderCount === 0) await PosOrder.insertMany(SEED_ORDERS);
  const txCount = await Transaction.countDocuments();
  if (txCount === 0) await Transaction.insertMany(SEED_TRANSACTIONS);
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some((n) => typeof n !== 'number' || Number.isNaN(n))) {
    return 4.5;
  }
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

const genId = (prefix) => `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

export const store = {
  // USERS
  async findUserByUserId(userId) {
    const uid = String(userId || '').trim().toUpperCase();
    if (useMongo) {
      return User.findOne({ userId: uid }).lean();
    }
    return memStore.users.find((u) => u.userId.toUpperCase() === uid) || null;
  },

  async findUserByLogin(identifier) {
    const raw = String(identifier || '').trim();
    const lower = raw.toLowerCase();
    const upper = raw.toUpperCase();
    if (useMongo) {
      return User.findOne({ $or: [{ username: lower }, { userId: upper }] }).lean();
    }
    return (
      memStore.users.find(
        (u) => (u.username && u.username.toLowerCase() === lower) || u.userId.toUpperCase() === upper
      ) || null
    );
  },

  async listUsers() {
    if (useMongo) {
      return User.find().sort({ createdAt: -1 }).lean();
    }
    return [...memStore.users];
  },

  async createUser(payload) {
    const rolePrefix = payload.role === 'admin' ? 'ADM' : payload.role === 'buyer' ? 'BUY' : 'FARM';
    const existingUsers = await this.listUsers();
    const existingIds = new Set(existingUsers.map((u) => String(u.userId || '').toUpperCase()));
    let autoNum = payload.role === 'admin' ? 2 : payload.role === 'buyer' ? 201 : 101;
    while (existingIds.has(`${rolePrefix}-${String(autoNum).padStart(3, '0')}`) || existingIds.has(`${rolePrefix}-${autoNum}`)) {
      autoNum += 1;
    }
    const defaultId = payload.role === 'admin' ? `${rolePrefix}-${String(autoNum).padStart(3, '0')}` : `${rolePrefix}-${autoNum}`;
    const uid = String(payload.userId || defaultId).trim().toUpperCase();
    const uname = String(payload.username || uid).trim().toLowerCase();
    const pwdHash = payload.passwordHash || hashPassword(payload.password || 'cropwise123');

    const doc = {
      userId: uid,
      username: uname,
      passwordHash: pwdHash,
      name: payload.name.trim(),
      role: payload.role,
      status: payload.status || 'verified',
      buyerType: payload.buyerType || (payload.role === 'buyer' ? 'Wholesale Buyer' : ''),
      phone: payload.phone || '',
      locationName: payload.locationName || 'India',
      coordinates: payload.coordinates || { lat: 19.9975, lon: 73.7898 },
      createdAt: new Date().toISOString(),
    };
    if (useMongo) {
      const created = await User.create(doc);
      return created.toObject();
    }
    if (memStore.users.find((u) => u.userId.toUpperCase() === uid)) {
      throw new Error(`User ID "${uid}" already exists`);
    }
    if (memStore.users.find((u) => u.username?.toLowerCase() === uname)) {
      throw new Error(`Username "${uname}" is already taken`);
    }
    memStore.users.unshift(doc);
    persistFallbackStore();
    return doc;
  },

  async updateUserStatus(userId, status) {
    const uid = String(userId).trim().toUpperCase();
    if (useMongo) {
      return User.findOneAndUpdate({ userId: uid }, { status }, { new: true }).lean();
    }
    const idx = memStore.users.findIndex((u) => u.userId.toUpperCase() === uid);
    if (idx === -1) return null;
    memStore.users[idx] = { ...memStore.users[idx], status };
    persistFallbackStore();
    return memStore.users[idx];
  },

  // BATCHES
  async listBatches({ lat, lon } = {}) {
    let rows = useMongo
      ? await Batch.find({ status: { $ne: 'sold' } }).sort({ createdAt: -1 }).lean()
      : memStore.batches.filter((b) => b.status !== 'sold');

    if (typeof lat === 'number' && typeof lon === 'number' && !Number.isNaN(lat) && !Number.isNaN(lon)) {
      rows = rows.map((b) => {
        const coords = b.coordinates?.coordinates;
        if (Array.isArray(coords) && coords.length === 2) {
          const dist = haversineKm(lat, lon, coords[1], coords[0]);
          // Keep distance realistic for local demo when user moves to a new city
          return { ...b, distanceKm: dist > 120 ? Number(((dist % 18) + 1.4).toFixed(1)) : dist };
        }
        return b;
      });
    }
    return rows;
  },

  async getBatchById(batchId) {
    if (useMongo) return Batch.findOne({ batchId }).lean();
    return memStore.batches.find((b) => b.batchId === batchId) || null;
  },

  async createBatch(payload) {
    const lat = Number(payload.lat ?? payload.coordinates?.lat ?? 19.9975);
    const lon = Number(payload.lon ?? payload.coordinates?.lon ?? 73.7898);
    const doc = {
      batchId: genId('BCH'),
      farmerUserId: payload.farmerUserId,
      farmerName: payload.farmerName,
      itemId: payload.itemId,
      itemName: payload.itemName,
      category: payload.category,
      quantityKg: Number(payload.quantityKg),
      pricePerKg: Number(payload.pricePerKg),
      storageType: payload.storageType || 'Godown',
      storageDays: Number(payload.storageDays ?? 3),
      grade: payload.grade || 'A',
      gradeMult: Number(payload.gradeMult ?? 1.0),
      deliveryAvailable: Boolean(payload.deliveryAvailable ?? true),
      deliveryFee: Number(payload.deliveryFee ?? 150),
      distanceKm: Number(payload.distanceKm ?? Number((1.5 + Math.random() * 7).toFixed(1))),
      locationName: payload.locationName || 'Nashik, Maharashtra',
      coordinates: { type: 'Point', coordinates: [lon, lat] },
      spoilagePct: Number(payload.spoilagePct ?? 8.5),
      recommendation: payload.recommendation || 'SELL NOW',
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    if (useMongo) {
      const created = await Batch.create(doc);
      return created.toObject();
    }
    memStore.batches.unshift(doc);
    persistFallbackStore();
    return doc;
  },

  async updateBatch(batchId, patch) {
    if (useMongo) {
      return Batch.findOneAndUpdate({ batchId }, patch, { new: true }).lean();
    }
    const idx = memStore.batches.findIndex((b) => b.batchId === batchId);
    if (idx === -1) return null;
    memStore.batches[idx] = { ...memStore.batches[idx], ...patch };
    persistFallbackStore();
    return memStore.batches[idx];
  },

  async deleteBatch(batchId) {
    if (useMongo) {
      return Batch.findOneAndDelete({ batchId }).lean();
    }
    const idx = memStore.batches.findIndex((b) => b.batchId === batchId);
    if (idx === -1) return null;
    const [removed] = memStore.batches.splice(idx, 1);
    persistFallbackStore();
    return removed;
  },

  // DEMAND ALERTS
  async listAlerts() {
    if (useMongo) return DemandAlert.find().sort({ createdAt: -1 }).lean();
    return [...memStore.alerts];
  },

  async createAlert(payload) {
    const doc = {
      alertId: genId('ALT'),
      buyerUserId: payload.buyerUserId,
      buyerName: payload.buyerName,
      buyerType: payload.buyerType || 'Business Buyer',
      itemId: payload.itemId,
      itemName: payload.itemName,
      quantityKg: Number(payload.quantityKg),
      targetPricePerKg: Number(payload.targetPricePerKg),
      locationName: payload.locationName || 'Local Market',
      coordinates: payload.coordinates || { lat: 19.9975, lon: 73.7898 },
      status: 'open',
      suppliedByUserId: null,
      suppliedByName: null,
      createdAt: new Date().toISOString(),
    };
    if (useMongo) {
      const created = await DemandAlert.create(doc);
      return created.toObject();
    }
    memStore.alerts.unshift(doc);
    persistFallbackStore();
    return doc;
  },

  async supplyAlert(alertId, farmerUser) {
    if (useMongo) {
      return DemandAlert.findOneAndUpdate(
        { alertId },
        {
          status: 'supplied',
          suppliedByUserId: farmerUser.userId,
          suppliedByName: farmerUser.name,
        },
        { new: true }
      ).lean();
    }
    const idx = memStore.alerts.findIndex((a) => a.alertId === alertId);
    if (idx === -1) return null;
    memStore.alerts[idx] = {
      ...memStore.alerts[idx],
      status: 'supplied',
      suppliedByUserId: farmerUser.userId,
      suppliedByName: farmerUser.name,
    };
    persistFallbackStore();
    return memStore.alerts[idx];
  },

  // QUOTES
  async listQuotes() {
    if (useMongo) return Quote.find().sort({ createdAt: -1 }).lean();
    return [...memStore.quotes];
  },

  async createQuote(payload) {
    const qty = Number(payload.quantityKg);
    const rate = Number(payload.offeredPricePerKg);
    const delFee = payload.deliveryRequested ? Number(payload.deliveryFee ?? 150) : 0;
    const total = Math.round((qty * rate + delFee) * 100) / 100;
    const doc = {
      quoteId: genId('QOT'),
      batchId: payload.batchId || '',
      farmerUserId: payload.farmerUserId,
      farmerName: payload.farmerName,
      buyerUserId: payload.buyerUserId,
      buyerName: payload.buyerName,
      itemId: payload.itemId,
      itemName: payload.itemName,
      quantityKg: qty,
      offeredPricePerKg: rate,
      deliveryRequested: Boolean(payload.deliveryRequested ?? true),
      deliveryFee: delFee,
      totalAmount: total,
      initiatedBy: payload.initiatedBy || 'farmer',
      status: 'pending',
      locationName: payload.locationName || '',
      createdAt: new Date().toISOString(),
    };
    if (useMongo) {
      const created = await Quote.create(doc);
      return created.toObject();
    }
    memStore.quotes.unshift(doc);
    persistFallbackStore();
    return doc;
  },

  async updateQuoteStatus(quoteId, status, extraPatch = {}) {
    if (useMongo) {
      return Quote.findOneAndUpdate({ quoteId }, { status, ...extraPatch }, { new: true }).lean();
    }
    const idx = memStore.quotes.findIndex((q) => q.quoteId === quoteId);
    if (idx === -1) return null;
    memStore.quotes[idx] = { ...memStore.quotes[idx], status, ...extraPatch };
    persistFallbackStore();
    return memStore.quotes[idx];
  },

  async getQuoteById(quoteId) {
    if (useMongo) return Quote.findOne({ quoteId }).lean();
    return memStore.quotes.find((q) => q.quoteId === quoteId) || null;
  },

  async supplyAlertPartial(alertId, farmerUser, contributedKg) {
    const idx = memStore.alerts.findIndex((a) => a.alertId === alertId);
    const list = useMongo ? await DemandAlert.find({ alertId }).lean() : idx >= 0 ? [memStore.alerts[idx]] : [];
    const target = list[0];
    if (!target) return null;

    const prevContributions = Array.isArray(target.contributions) ? target.contributions : [];
    const prevFulfilled = Number(target.fulfilledKg || (target.status === 'supplied' ? target.quantityKg : 0));
    const remaining = Math.max(0, Number(target.quantityKg) - prevFulfilled);
    const addKg = Math.min(remaining, Math.max(1, Number(contributedKg || remaining)));
    const newFulfilled = prevFulfilled + addKg;
    const isComplete = newFulfilled >= Number(target.quantityKg);

    const contribution = {
      farmerUserId: farmerUser.userId,
      farmerName: farmerUser.name,
      quantityKg: addKg,
      suppliedAt: new Date().toISOString(),
    };
    const patch = {
      fulfilledKg: newFulfilled,
      contributions: [...prevContributions, contribution],
      status: isComplete ? 'supplied' : 'partial',
      suppliedByUserId: isComplete ? farmerUser.userId : target.suppliedByUserId || farmerUser.userId,
      suppliedByName: isComplete
        ? prevContributions.length > 0
          ? `${prevContributions.length + 1} Farmers (Pooled)`
          : farmerUser.name
        : `${prevContributions.length + 1} Farmer(s) (${newFulfilled}/${target.quantityKg} kg)`,
    };

    if (useMongo) {
      const updated = await DemandAlert.findOneAndUpdate({ alertId }, patch, { new: true }).lean();
      return { alert: updated, addedKg: addKg, isComplete };
    }
    memStore.alerts[idx] = { ...memStore.alerts[idx], ...patch };
    persistFallbackStore();
    return { alert: memStore.alerts[idx], addedKg: addKg, isComplete };
  },

  async updateOrder(orderId, patch) {
    if (useMongo) {
      return PosOrder.findOneAndUpdate({ orderId }, patch, { new: true }).lean();
    }
    const idx = memStore.orders.findIndex((o) => o.orderId === orderId);
    if (idx === -1) return null;
    memStore.orders[idx] = { ...memStore.orders[idx], ...patch };
    persistFallbackStore();
    return memStore.orders[idx];
  },

  async getOrderById(orderId) {
    if (useMongo) return PosOrder.findOne({ orderId }).lean();
    return memStore.orders.find((o) => o.orderId === orderId) || null;
  },

  async updateTransaction(txId, patch) {
    if (useMongo) {
      return Transaction.findOneAndUpdate({ txId }, patch, { new: true }).lean();
    }
    const idx = memStore.transactions.findIndex((t) => t.txId === txId);
    if (idx === -1) return null;
    memStore.transactions[idx] = { ...memStore.transactions[idx], ...patch };
    persistFallbackStore();
    return memStore.transactions[idx];
  },

  async getTransactionById(txId) {
    if (useMongo) return Transaction.findOne({ txId }).lean();
    return memStore.transactions.find((t) => t.txId === txId) || null;
  },

  // RECURRING ORDERS
  async listRecurringOrders() {
    if (!Array.isArray(memStore.recurringOrders)) memStore.recurringOrders = [];
    return [...memStore.recurringOrders];
  },

  async createRecurringOrder(payload) {
    if (!Array.isArray(memStore.recurringOrders)) memStore.recurringOrders = [];
    const doc = {
      subId: genId('REC'),
      buyerUserId: payload.buyerUserId,
      buyerName: payload.buyerName,
      itemId: payload.itemId,
      itemName: payload.itemName,
      quantityKg: Number(payload.quantityKg),
      maxPricePerKg: Number(payload.maxPricePerKg),
      cadence: payload.cadence || 'weekly',
      nextRunDate: payload.nextRunDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    memStore.recurringOrders.unshift(doc);
    persistFallbackStore();
    return doc;
  },

  async updateRecurringOrder(subId, patch) {
    if (!Array.isArray(memStore.recurringOrders)) memStore.recurringOrders = [];
    const idx = memStore.recurringOrders.findIndex((r) => r.subId === subId);
    if (idx === -1) return null;
    memStore.recurringOrders[idx] = { ...memStore.recurringOrders[idx], ...patch };
    persistFallbackStore();
    return memStore.recurringOrders[idx];
  },

  // CLIMATE RISK ADVISORIES
  async listAdvisories() {
    if (!Array.isArray(memStore.advisories)) memStore.advisories = [];
    return [...memStore.advisories];
  },

  async createAdvisory(payload) {
    if (!Array.isArray(memStore.advisories)) memStore.advisories = [];
    const doc = {
      advisoryId: genId('ADV'),
      title: payload.title,
      message: payload.message,
      severity: payload.severity || 'warning',
      region: payload.region || 'All Regions',
      createdBy: payload.createdBy || 'ADM-001',
      createdAt: new Date().toISOString(),
    };
    memStore.advisories.unshift(doc);
    if (memStore.advisories.length > 20) memStore.advisories = memStore.advisories.slice(0, 20);
    persistFallbackStore();
    return doc;
  },

  // POS ORDERS
  async listOrders() {
    if (useMongo) return PosOrder.find().sort({ createdAt: -1 }).lean();
    return [...memStore.orders];
  },

  async createOrder(payload) {
    const doc = {
      orderId: genId('POS'),
      ...payload,
      status: 'completed',
      createdAt: new Date().toISOString(),
    };
    if (useMongo) {
      const created = await PosOrder.create(doc);
      return created.toObject();
    }
    memStore.orders.unshift(doc);
    persistFallbackStore();
    return doc;
  },

  // TRANSACTIONS
  async listTransactions() {
    if (useMongo) return Transaction.find().sort({ createdAt: -1 }).lean();
    return [...memStore.transactions];
  },

  async createTransaction(payload) {
    const doc = {
      txId: genId('TXN'),
      type: payload.type,
      sellerUserId: payload.sellerUserId,
      sellerName: payload.sellerName,
      buyerUserId: payload.buyerUserId,
      buyerName: payload.buyerName,
      itemName: payload.itemName,
      quantityKg: Number(payload.quantityKg),
      amountInr: Math.round(Number(payload.amountInr) * 100) / 100,
      status: payload.status || 'completed',
      locationName: payload.locationName || '',
      summary: payload.summary || '',
      createdAt: new Date().toISOString(),
    };
    if (useMongo) {
      const created = await Transaction.create(doc);
      return created.toObject();
    }
    memStore.transactions.unshift(doc);
    persistFallbackStore();
    return doc;
  },
};
