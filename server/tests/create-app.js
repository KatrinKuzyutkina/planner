const express = require('express');
const bcrypt = require('bcrypt');
const { db, dbQuery } = require('./memory-db');
const { sanitizeRole, generateToken, authenticateToken, authorizeRoles } = require('../src/auth');
const { buildSubscriptionSnapshot, buildUserProfile, getPlanById, toIsoOrNull, SUBSCRIPTION_PLANS } = require('../src/services/subscriptionService');
const { createFinanceOperation, updateFinanceOperation, deleteFinanceOperation } = require('../src/services/financeService');
const { registerAllRoutes } = require('../src/routing/register-all-routes');

const savedMessages = [];

async function getUserById(userId) {
  const rows = await dbQuery(
    'SELECT id, username, role, subscription_plan, subscription_status, subscription_started_at, subscription_expires_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );
  return rows[0] || null;
}

function createApp() {
  const app = express();
  app.use(express.json());
  registerAllRoutes(app, {
    ai: {
      dbQuery,
      authenticateToken,
      ensureAiChatStorage: async () => {},
      createAiSession: async () => ({ id: 1, title: 'Диалог' }),
      resolveSessionId: async () => 1,
      saveAiChatMessage: async (userId, projectId, sessionId, role, content) => {
        savedMessages.push({ userId, projectId, sessionId, role, content });
      },
      NEURO_API_BASE_URL: 'http://neuro.test',
      NEURO_CHAT_PATH: '/chat/completions',
      NEURO_MODEL: 'test-model',
      NEURO_REQUEST_FORMAT: 'openai',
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
      broadcastAdminEvent: () => {},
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
  return app;
}

module.exports = {
  createApp,
  savedMessages,
};
