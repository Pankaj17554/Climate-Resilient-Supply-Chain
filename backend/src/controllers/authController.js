import { store } from '../services/dataStore.js';
import { signToken } from '../middleware/authMiddleware.js';

export async function login(req, res) {
  try {
    const { name, userId } = req.body || {};
    if (!userId || !name) {
      return res.status(400).json({ error: 'Please enter both Name and User ID.' });
    }

    const cleanId = String(userId).trim().toUpperCase();
    const cleanName = String(name).trim();

    const user = await store.findUserByUserId(cleanId);
    if (!user) {
      return res.status(401).json({
        error: `User ID "${cleanId}" is not registered. Use a demo ID (e.g. FARM-101, BUY-201, ADM-001) or ask Admin to add it.`,
      });
    }

    if (user.name.trim().toLowerCase() !== cleanName.toLowerCase()) {
      return res.status(401).json({
        error: `Name does not match registered account for ${cleanId}. Expected "${user.name}".`,
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        error: `Account ${cleanId} is currently suspended by Admin.`,
      });
    }

    const token = signToken(user);
    return res.json({
      token,
      user,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Login failed.' });
  }
}

export async function getMe(req, res) {
  return res.json({ user: req.user });
}

export async function getDemoAccounts(_req, res) {
  try {
    const users = await store.listUsers();
    const safeList = users.map((u) => ({
      userId: u.userId,
      name: u.name,
      role: u.role,
      status: u.status,
      buyerType: u.buyerType || '',
    }));
    return res.json({ accounts: safeList });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
