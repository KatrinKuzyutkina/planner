const { dbQuery } = require('../database/mysql-connection');

let aiStorageReady = false;
let aiStoragePromise = null;

async function ensureAiChatStorage() {
  if (aiStorageReady) return;
  if (aiStoragePromise) return aiStoragePromise;

  aiStoragePromise = (async () => {
    await dbQuery("CREATE TABLE IF NOT EXISTS ai_chat_sessions (" +
      " id INT AUTO_INCREMENT PRIMARY KEY," +
      " user_id INT NOT NULL," +
      " project_id INT NULL," +
      " title VARCHAR(255) NOT NULL DEFAULT 'New chat'," +
      " created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP," +
      " updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP," +
      " INDEX idx_ai_sessions_user_project_updated (user_id, project_id, updated_at)" +
      ")");

    await dbQuery("CREATE TABLE IF NOT EXISTS ai_chat_messages (" +
      " id INT AUTO_INCREMENT PRIMARY KEY," +
      " user_id INT NOT NULL," +
      " project_id INT NULL," +
      " session_id INT NULL," +
      " role ENUM('user', 'assistant') NOT NULL," +
      " content TEXT NOT NULL," +
      " created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP," +
      " INDEX idx_ai_chat_user_project_time (user_id, project_id, created_at)," +
      " INDEX idx_ai_chat_session_time (session_id, created_at)" +
      ")");

    try {
      await dbQuery('ALTER TABLE ai_chat_messages ADD COLUMN session_id INT NULL AFTER project_id');
    } catch (_) {}
    try {
      await dbQuery('ALTER TABLE ai_chat_messages ADD INDEX idx_ai_chat_session_time (session_id, created_at)');
    } catch (_) {}

    await dbQuery("INSERT INTO ai_chat_sessions (user_id, project_id, title) " +
      "SELECT DISTINCT m.user_id, m.project_id, 'Imported chat' " +
      "FROM ai_chat_messages m " +
      "LEFT JOIN ai_chat_sessions s ON s.user_id = m.user_id AND (s.project_id <=> m.project_id) AND s.title = 'Imported chat' " +
      "WHERE m.session_id IS NULL AND s.id IS NULL");

    await dbQuery("UPDATE ai_chat_messages m " +
      "JOIN ai_chat_sessions s ON s.user_id = m.user_id AND (s.project_id <=> m.project_id) AND s.title = 'Imported chat' " +
      "SET m.session_id = s.id " +
      "WHERE m.session_id IS NULL");

    aiStorageReady = true;
  })();

  try {
    await aiStoragePromise;
  } catch (error) {
    aiStoragePromise = null;
    throw error;
  }
}

async function createAiSession(userId, projectId, title = '') {
  const sessionTitle = String(title || '').trim() || 'New chat';
  const result = await dbQuery('INSERT INTO ai_chat_sessions (user_id, project_id, title) VALUES (?, ?, ?)', [userId, projectId, sessionTitle]);
  return { id: result.insertId, title: sessionTitle };
}

async function resolveSessionId(userId, projectId, rawSessionId) {
  const parsedSessionId =
    rawSessionId !== null && rawSessionId !== undefined && rawSessionId !== '' && !isNaN(Number(rawSessionId))
      ? Number(rawSessionId)
      : null;

  if (parsedSessionId !== null) {
    const rows = await dbQuery('SELECT id FROM ai_chat_sessions WHERE id = ? AND user_id = ?', [parsedSessionId, userId]);
    if (!rows.length) {
      const error = new Error('Session not found');
      error.code = 404;
      throw error;
    }
    return parsedSessionId;
  }

  const created = await createAiSession(userId, projectId, 'New chat');
  return created.id;
}

function saveAiChatMessage(userId, projectId, sessionId, role, content) {
  return dbQuery(
    'INSERT INTO ai_chat_messages (user_id, project_id, session_id, role, content) VALUES (?, ?, ?, ?, ?)',
    [userId, projectId, sessionId, role, content]
  );
}

module.exports = {
  ensureAiChatStorage,
  createAiSession,
  resolveSessionId,
  saveAiChatMessage,
};
