const { sanitizeRole } = require('./jwt-token');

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
  authorizeRoles,
};
