const jwt = require('jsonwebtoken');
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

module.exports = {
  sanitizeRole,
  buildTokenPayload,
  generateToken,
};
