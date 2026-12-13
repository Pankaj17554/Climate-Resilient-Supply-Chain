import { store } from '../services/dataStore.js';
import { signToken } from '../middleware/authMiddleware.js';
import { hashPassword, verifyPassword, sanitizeUser } from '../services/passwordUtils.js';

export async function login(req, res) {
  try {
    const { username, userId, password, role } = req.body || {};
    const identifier = String(username || userId || '').trim();
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Please enter both Username and Password.' });
    }

    const user = await store.findUserByLogin(identifier);
    if (!user) {
      return res.status(401).json({
        error: `Account "${identifier}" not found. Check your username or register a new account.`,
      });
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({
        error: 'Incorrect password. Please try again.',
      });
    }

    if (role && ['farmer', 'buyer', 'admin'].includes(role) && user.role !== role) {
      return res.status(403).json({
        error: `Role mismatch: "${user.username}" is registered as "${user.role}", not "${role}".`,
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        error: `Account ${user.userId} is currently suspended by Admin.`,
      });
    }

    const safeUser = sanitizeUser(user);
    const token = signToken(safeUser);
    return res.json({
      token,
      user: safeUser,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Login failed.' });
  }
}

export async function register(req, res) {
  try {
    const { name, username, password, role, buyerType, phone, locationName, coordinates } = req.body || {};
    if (!name || !username || !password) {
      return res.status(400).json({ error: 'Full Name, Username, and Password are required.' });
    }
    if (String(username).trim().length < 3) {
      return res.status(400).json({ error: 'Username must be at least 3 characters.' });
    }
    if (String(password).length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters.' });
    }
    if (!['farmer', 'buyer'].includes(role)) {
      return res.status(403).json({
        error: 'Self-registration is available only for Farmer / Seller and Buyer roles. Admin accounts must be created by an existing Admin.',
      });
    }

    const created = await store.createUser({
      name,
      username,
      passwordHash: hashPassword(password),
      role,
      buyerType: role === 'buyer' ? buyerType || 'Business Buyer' : '',
      phone: phone || '',
      locationName: locationName || 'India',
      coordinates,
      status: 'verified',
    });

    const safeUser = sanitizeUser(created);
    const token = signToken(safeUser);
    return res.status(201).json({
      token,
      user: safeUser,
    });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Registration failed.' });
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
      username: u.username,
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
