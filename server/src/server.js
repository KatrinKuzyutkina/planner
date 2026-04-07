const express = require('express');
const http = require('http');
const cors = require('cors');
const bcrypt = require('bcrypt');
const { setupSwagger } = require('../swagger');
const { PORT, NEURO_API_BASE_URL, NEURO_CHAT_PATH, NEURO_MODEL, NEURO_REQUEST_FORMAT } = require('./config/env');
const { db, dbQuery, connectDatabase } = require('./db/connection');
const { runCoreMigrations } = require('./db/migrations');
const { sanitizeRole, generateToken, authenticateToken, authorizeRoles } = require('./middleware/auth');
const { buildSubscriptionSnapshot, buildUserProfile, getPlanById, toIsoOrNull, SUBSCRIPTION_PLANS } = require('./services/subscriptionService');
const { ensureAiChatStorage, createAiSession, resolveSessionId, saveAiChatMessage } = require('./services/aiChatService');
const { createFinanceOperation, updateFinanceOperation, deleteFinanceOperation } = require('./services/financeService');
const { attachAdminWebSocketServer, broadcastAdminEvent } = require('./websocket/adminNotifications');
const { registerAiRoutes } = require('./routes/aiRoutes');
const { registerAuthRoutes } = require('./routes/authRoutes');
const { registerTaskRoutes } = require('./routes/taskRoutes');
const { registerProjectRoutes } = require('./routes/projectRoutes');
const { registerFinanceRoutes } = require('./routes/financeRoutes');
const { registerCategoryRoutes } = require('./routes/categoryRoutes');
const { registerNoteRoutes } = require('./routes/noteRoutes');
const { registerSettingsRoutes } = require('./routes/settingsRoutes');

const app = express();

app.use(cors({
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

connectDatabase(runCoreMigrations);

async function getUserById(userId) {
  const rows = await dbQuery(
    'SELECT id, username, role, subscription_plan, subscription_status, subscription_started_at, subscription_expires_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  return rows[0] || null;
}

registerAiRoutes(app, {
  dbQuery,
  authenticateToken,
  ensureAiChatStorage,
  createAiSession,
  resolveSessionId,
  saveAiChatMessage,
  NEURO_API_BASE_URL,
  NEURO_CHAT_PATH,
  NEURO_MODEL,
  NEURO_REQUEST_FORMAT,
});

registerAuthRoutes(app, {
  db,
  bcrypt,
  authenticateToken,
  authorizeRoles,
  generateToken,
  sanitizeRole,
  buildSubscriptionSnapshot,
  buildUserProfile,
  getPlanById,
  toIsoOrNull,
  SUBSCRIPTION_PLANS,
  getUserById,
  broadcastAdminEvent,
});

registerTaskRoutes(app, {
  db,
  authenticateToken,
  createFinanceOperation,
  updateFinanceOperation,
  deleteFinanceOperation,
});

registerProjectRoutes(app, {
  db,
  authenticateToken,
});

registerFinanceRoutes(app, {
  db,
  authenticateToken,
});

registerCategoryRoutes(app, {
  db,
  authenticateToken,
});

registerNoteRoutes(app, {
  db,
  authenticateToken,
});

registerSettingsRoutes(app, {
  db,
  authenticateToken,
});

const server = http.createServer(app);
attachAdminWebSocketServer(server, sanitizeRole);

setupSwagger(app, PORT);
server.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});
