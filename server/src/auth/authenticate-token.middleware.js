const jwt = require('jsonwebtoken');
const { db } = require('../database/mysql-connection');
const { JWT_SECRET } = require('../config/env');
const { sanitizeRole } = require('./jwt-token');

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

module.exports = {
  authenticateToken,
};
