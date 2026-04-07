const jwt = require('jsonwebtoken');
const { db } = require('../db/connection');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');

function sanitizeRole(role) {
  const value = String(role || '').trim().toLowerCase();
  return ['user', 'admin'].includes(value) ? value : 'user';
}

function buildTokenPayload(user) {
  return {
    id: user.id,
    username: user.username,
    role: sanitizeRole(user.role),
  };
}

function generateToken(user) {
  const payload = buildTokenPayload(user);
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  const decoded = jwt.decode(token);
  const expiresAt = decoded?.exp ? new Date(decoded.exp * 1000).toISOString() : null;
  return { token, expiresAt, expiresIn: JWT_EXPIRES_IN };
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Token not provided' });

  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) return res.status(401).json({ message: 'Invalid token' });

    db.query('SELECT id, username, role FROM users WHERE id = ? LIMIT 1', [payload.id], (dbErr, rows) => {
      if (dbErr) return res.status(500).json({ message: 'Server error' });
      if (!rows.length) return res.status(401).json({ message: 'User not found' });

      req.user = {
        id: rows[0].id,
        username: rows[0].username,
        role: sanitizeRole(rows[0].role),
      };
      next();
    });
  });
}

function authorizeRoles(...allowedRoles) {
  const roleSet = new Set((allowedRoles || []).map((role) => sanitizeRole(role)));
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    if (!roleSet.has(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: insufficient role' });
    }
    next();
  };
}

module.exports = {
  sanitizeRole,
  buildTokenPayload,
  generateToken,
  authenticateToken,
  authorizeRoles,
};
