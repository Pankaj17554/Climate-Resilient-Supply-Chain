import { store, isMongoReady } from '../services/dataStore.js';
import { hashPassword, sanitizeUser } from '../services/passwordUtils.js';

export async function getAdminOverview(_req, res) {
  try {
    const [users, batches, quotes, alerts, orders, transactions] = await Promise.all([
      store.listUsers(),
      store.listBatches(),
      store.listQuotes(),
      store.listAlerts(),
      store.listOrders(),
      store.listTransactions(),
    ]);

    const totalVolumeInr = Math.round(
      transactions.reduce((sum, tx) => sum + Number(tx.amountInr || 0), 0) * 100
    ) / 100;

    return res.json({
      counts: {
        users: users.length,
        verifiedUsers: users.filter((u) => u.status === 'verified').length,
        suspendedUsers: users.filter((u) => u.status === 'suspended').length,
        activeBatches: batches.filter((b) => b.status === 'active').length,
        quotes: quotes.length,
        openAlerts: alerts.filter((a) => a.status === 'open').length,
        posOrders: orders.length,
        transactions: transactions.length,
        totalVolumeInr,
      },
      databaseMode: isMongoReady() ? 'MongoDB (2dsphere)' : 'Local Persistent Store',
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function listUsers(_req, res) {
  try {
    const users = await store.listUsers();
    return res.json({ users: users.map(sanitizeUser) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function addUser(req, res) {
  try {
    const { name, username, password, userId, role, buyerType, locationName, phone } = req.body || {};
    if (!name || !username || !password || !['farmer', 'buyer', 'admin'].includes(role)) {
      return res.status(400).json({
        error: 'Valid name, username, password, and role (farmer/buyer/admin) are required.',
      });
    }
    if (String(password).length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters.' });
    }
    const user = await store.createUser({
      name,
      username,
      passwordHash: hashPassword(password),
      userId,
      role,
      buyerType,
      locationName,
      phone,
      status: 'verified',
    });
    return res.status(201).json({ user: sanitizeUser(user) });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

export async function updateUserStatus(req, res) {
  try {
    const { status } = req.body || {};
    if (!['verified', 'pending', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Use verified, pending, or suspended.' });
    }
    if (req.params.userId.toUpperCase() === req.user.userId && status === 'suspended') {
      return res.status(400).json({ error: 'You cannot suspend your own active Admin account.' });
    }
    const updated = await store.updateUserStatus(req.params.userId, status);
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function listAllTransactions(req, res) {
  try {
    const typeFilter = String(req.query.type || 'all');
    const search = String(req.query.search || '').trim().toLowerCase();
    let transactions = await store.listTransactions();

    if (typeFilter !== 'all') {
      transactions = transactions.filter((t) => t.type === typeFilter);
    }
    if (search) {
      transactions = transactions.filter(
        (t) =>
          t.txId.toLowerCase().includes(search) ||
          t.sellerName.toLowerCase().includes(search) ||
          t.sellerUserId.toLowerCase().includes(search) ||
          t.buyerName.toLowerCase().includes(search) ||
          t.buyerUserId.toLowerCase().includes(search) ||
          t.itemName.toLowerCase().includes(search) ||
          (t.locationName || '').toLowerCase().includes(search)
      );
    }

    return res.json({ transactions });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
