const { sanitizeRole, buildTokenPayload, generateToken } = require('./jwt-token');
const { authenticateToken } = require('./authenticate-token.middleware');
const { authorizeRoles } = require('./authorize-roles.middleware');

module.exports = {
  sanitizeRole,
  buildTokenPayload,
  generateToken,
  authenticateToken,
  authorizeRoles,
};
