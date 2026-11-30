const express = require('express');
const http = require('http');
const cors = require('cors');
const bcrypt = require('bcrypt');
const { setupSwagger } = require('../swagger');
const { PORT, NEURO_API_BASE_URL, NEURO_CHAT_PATH, NEURO_MODEL, NEURO_REQUEST_FORMAT } = require('./config/env');
const { db, dbQuery, connectDatabase } = require('./database/mysql-connection');
const { runCoreMigrations } = require('./database/run-migrations');
const { sanitizeRole, generateToken, authenticateToken, authorizeRoles } = require('./auth');
const { buildSubscriptionSnapshot, buildUserProfile, getPlanById, toIsoOrNull, SUBSCRIPTION_PLANS } = require('./services/subscriptionService');
const { ensureAiChatStorage, createAiSession, resolveSessionId, saveAiChatMessage } = require('./services/aiChatService');
const { createFinanceOperation, updateFinanceOperation, deleteFinanceOperation } = require('./services/financeService');
const { attachAdminWebSocketServer, broadcastAdminEvent } = require('./websockets/admin-notifications.websocket');
const { registerAllRoutes } = require('./routing/register-all-routes');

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

registerAllRoutes(app, {
  ai: {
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
  },
  auth: {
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
  },
  tasks: {
    db,
    authenticateToken,
    createFinanceOperation,
    updateFinanceOperation,
    deleteFinanceOperation,
  },
  projects: { db, authenticateToken },
  finance: { db, authenticateToken },
  categories: { db, authenticateToken },
  notes: { db, authenticateToken },
  settings: { db, authenticateToken },
});

const server = http.createServer(app);
attachAdminWebSocketServer(server, sanitizeRole);

setupSwagger(app, PORT);
server.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});
