import jwt from 'jsonwebtoken';
import { store } from '../services/dataStore.js';
import { sanitizeUser } from '../services/passwordUtils.js';

const JWT_SECRET = process.env.JWT_SECRET || 'cropwise-dev-secret-key-2026';

export function signToken(user) {
  return jwt.sign(
    {
      userId: user.userId,
      username: user.username,
      name: user.name,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await store.findUserByUserId(decoded.userId);
    if (!user) {
      return res.status(401).json({ error: 'User account not found.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Your account is suspended. Contact Admin.' });
    }
    req.user = sanitizeUser(user);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

export async function requireSseAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : String(req.query.token || '').trim();
    if (!token) return res.status(401).json({ error: 'SSE auth token required.' });
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await store.findUserByUserId(decoded.userId);
    if (!user || user.status === 'suspended') {
      return res.status(401).json({ error: 'Invalid SSE user session.' });
    }
    req.user = sanitizeUser(user);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired SSE token.' });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied for role "${req.user.role}". Required: ${allowedRoles.join(' or ')}.`,
      });
    }
    next();
  };
}
