const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { setupSwagger } = require('./swagger');
require('dotenv').config();

const app = express();
app.use(cors({
  origin: true, // РѕС‚СЂР°Р¶Р°С‚СЊ Р·Р°РїСЂР°С€РёРІР°РµРјС‹Р№ Origin
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  credentials: true
}));
app.use(express.json());
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// РќР°СЃС‚СЂРѕР№РєР° РїРѕРґРєР»СЋС‡РµРЅРёСЏ Рє Р±Р°Р·Рµ РґР°РЅРЅС‹С… MySQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'zie8Ri3u', 
  database: 'task_planner',
  dateStrings: true,
});

// РџСЂРѕРІРµСЂРєР° РїРѕРґРєР»СЋС‡РµРЅРёСЏ Рє Р±Р°Р·Рµ РґР°РЅРЅС‹С…
db.connect((err) => {
  if (err) {
    console.error('MySQL connection error:', err.message);
    process.exit(1); 
  }
  console.log('Connected to MySQL');
  ensureUsersRoleColumn().catch((migrationError) => {
    console.error('users.role migration error:', migrationError.message);
  });
});

// --- РђСѓС‚РµРЅС‚РёС„РёРєР°С†РёСЏ ---
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
const NEURO_API_BASE_URL = process.env.NEURO_API_BASE_URL || '';
const NEURO_CHAT_PATH = process.env.NEURO_CHAT_PATH || '/chat/completions';
const NEURO_MODEL = process.env.NEURO_MODEL || 'gpt-4o-mini';
const NEURO_REQUEST_FORMAT = process.env.NEURO_REQUEST_FORMAT || 'openai';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function sanitizeRole(role) {
  const value = String(role || '').trim().toLowerCase();
  return ['user', 'admin'].includes(value) ? value : 'user';
}

function buildTokenPayload(user) {
  return {
    id: user.id,
    username: user.username,
    role: sanitizeRole(user.role)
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
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Token not provided' });
  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) return res.status(401).json({ message: 'Invalid token' });
    req.user = {
      id: payload.id,
      username: payload.username,
      role: sanitizeRole(payload.role)
    };
    next();
  });}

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

let aiStorageReady = false;
let aiStoragePromise = null;

function dbQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

async function ensureUsersRoleColumn() {
  try {
    await dbQuery("ALTER TABLE users ADD COLUMN role ENUM('user','admin') NOT NULL DEFAULT 'user' AFTER password");
  } catch (_) {}
}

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
  return dbQuery('INSERT INTO ai_chat_messages (user_id, project_id, session_id, role, content) VALUES (?, ?, ?, ?, ?)',
    [userId, projectId, sessionId, role, content]);
}

app.get('/ai/assistant/sessions', authenticateToken, async (req, res) => {
  try {
    await ensureAiChatStorage();
    const rawProjectId = req.query.projectId;
    const projectId = rawProjectId && !isNaN(Number(rawProjectId)) ? Number(rawProjectId) : null;

    let sql = 'SELECT id, title, project_id, created_at, updated_at FROM ai_chat_sessions WHERE user_id = ?';
    const params = [req.user.id];
    if (projectId !== null) {
      sql += ' AND project_id = ?';
      params.push(projectId);
    } else {
      sql += ' AND project_id IS NULL';
    }
    sql += ' ORDER BY updated_at DESC, id DESC LIMIT 100';

    const rows = await dbQuery(sql, params);
    return res.json({
      sessions: (rows || []).map((s) => ({
        id: s.id,
        title: s.title,
        projectId: s.project_id,
        createdAt: s.created_at,
        updatedAt: s.updated_at
      }))
    });
  } catch (error) {
    console.error('AI sessions load error:', error.message);
    return res.status(500).json({ message: 'Server error' });
  }
});

app.post('/ai/assistant/sessions', authenticateToken, async (req, res) => {
  try {
    await ensureAiChatStorage();
    const rawProjectId = req.body?.projectId;
    const projectId = rawProjectId !== null && rawProjectId !== undefined && rawProjectId !== '' && !isNaN(Number(rawProjectId))
      ? Number(rawProjectId)
      : null;

    const created = await createAiSession(req.user.id, projectId, req.body?.title);
    return res.status(201).json({ session: { id: created.id, title: created.title, projectId } });
  } catch (error) {
    console.error('AI session create error:', error.message);
    return res.status(500).json({ message: 'Server error' });
  }
});

app.get('/ai/assistant/history', authenticateToken, async (req, res) => {
  try {
    await ensureAiChatStorage();

    const rawSessionId = req.query.sessionId;
    const sessionId = rawSessionId && !isNaN(Number(rawSessionId)) ? Number(rawSessionId) : null;
    const rawProjectId = req.query.projectId;
    const projectId = rawProjectId && !isNaN(Number(rawProjectId)) ? Number(rawProjectId) : null;

    let sql = 'SELECT role, content, created_at FROM ai_chat_messages WHERE user_id = ?';
    const params = [req.user.id];

    if (sessionId !== null) {
      sql += ' AND session_id = ?';
      params.push(sessionId);
    } else if (projectId !== null) {
      sql += ' AND project_id = ?';
      params.push(projectId);
    } else {
      sql += ' AND project_id IS NULL';
    }

    sql += ' ORDER BY created_at ASC, id ASC LIMIT 400';
    const rows = await dbQuery(sql, params);
    return res.json({
      messages: (rows || []).map((item) => ({
        role: item.role,
        content: item.content,
        createdAt: item.created_at
      }))
    });
  } catch (error) {
    console.error('AI history load error:', error.message);
    return res.status(500).json({ message: 'Server error' });
  }
});

app.post('/ai/assistant', authenticateToken, async (req, res) => {
  try {
    const neuroApiKey = process.env.NEURO_API_KEY;
    const neuroBaseUrl = (NEURO_API_BASE_URL || '').trim();
    if (!neuroApiKey) {
      return res.status(500).json({ message: 'NEURO_API_KEY is not configured on server' });
    }
    if (!neuroBaseUrl) {
      return res.status(500).json({ message: 'NEURO_API_BASE_URL is not configured on server' });
    }

    await ensureAiChatStorage();

    const { message, history = [], context = null, projectId: rawProjectId = null, sessionId: rawSessionId = null } = req.body || {};
    const trimmedMessage = String(message || '').trim();
    const projectId = rawProjectId !== null && rawProjectId !== '' && !isNaN(Number(rawProjectId))
      ? Number(rawProjectId)
      : null;

    if (!trimmedMessage) {
      return res.status(400).json({ message: 'Message is required' });
    }
    if (trimmedMessage.length > 2000) {
      return res.status(400).json({ message: 'Message is too long' });
    }

    let sessionId;
    try {
      sessionId = await resolveSessionId(req.user.id, projectId, rawSessionId);
    } catch (sessionError) {
      const code = sessionError.code || 500;
      return res.status(code).json({ message: sessionError.message || 'Session error' });
    }

    const safeHistory = Array.isArray(history)
      ? history.filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
          .slice(-12)
          .map((item) => ({ role: item.role, content: item.content.slice(0, 2000) }))
      : [];

    const messages = [{
      role: 'system',
      content: 'You are an AI assistant for task and finance management. Reply in Russian, concise and practical. Give advice on planning, prioritization, productivity, and financial discipline. Ask a clarifying question if context is insufficient.'
    }];

    if (context && typeof context === 'object') {
      messages.push({ role: 'system', content: `User context (JSON): ${JSON.stringify(context).slice(0, 5000)}` });
    }
    messages.push(...safeHistory, { role: 'user', content: trimmedMessage });

    const endpoint = `${neuroBaseUrl.replace(/\/$/, '')}${NEURO_CHAT_PATH}`;
    const requestBody = NEURO_REQUEST_FORMAT === 'apifreellm'
      ? { message: trimmedMessage, model: NEURO_MODEL || 'apifreellm' }
      : { model: NEURO_MODEL, messages, temperature: 0.5, max_tokens: 600 };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${neuroApiKey}` },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI provider error:', response.status, errorText);
      let providerMessage = '';
      try {
        const parsed = JSON.parse(errorText);
        providerMessage = parsed?.error?.message || parsed?.message || '';
      } catch (_) {
        providerMessage = '';
      }
      const message = providerMessage ? `AI provider request failed: ${providerMessage}` : 'AI provider request failed';
      return res.status(502).json({ message, providerStatus: response.status });
    }

    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content || data?.message?.content || data?.message || data?.response || data?.answer || data?.text;
    if (!answer) {
      return res.status(502).json({ message: 'Empty AI response' });
    }

    try {
      await saveAiChatMessage(req.user.id, projectId, sessionId, 'user', trimmedMessage);
      await saveAiChatMessage(req.user.id, projectId, sessionId, 'assistant', String(answer));
      await dbQuery('UPDATE ai_chat_sessions SET updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?', [sessionId, req.user.id]);
    } catch (saveErr) {
      console.error('AI history save error:', saveErr.message);
    }

    return res.json({ answer, sessionId });
  } catch (error) {
    console.error('Error in /ai/assistant:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

app.post('/auth/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }
    // РџСЂРѕРІРµСЂРёРј, С‡С‚Рѕ РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ СЃ С‚Р°РєРёРј username РЅРµС‚
    db.query('SELECT id FROM users WHERE username = ?', [username], async (err, rows) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (rows.length > 0) return res.status(409).json({ message: 'User with this username already exists' });

      const hash = await bcrypt.hash(password, 10);
      db.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, hash, 'user'], (err, result) => {
        if (err) return res.status(500).json({ message: 'Server error' });
        const user = { id: result.insertId, username, role: 'user' };
        const auth = generateToken(user);
        res.status(201).json({ user, token: auth.token, expiresAt: auth.expiresAt, expiresIn: auth.expiresIn });
      });
    });
  } catch (e) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Р’С…РѕРґ
app.post('/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }
  db.query('SELECT id, username, password, role FROM users WHERE username = ?', [username], async (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (rows.length === 0) return res.status(401).json({ message: 'Invalid credentials' });
    const userRow = rows[0];
    const ok = await bcrypt.compare(password, userRow.password);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    const user = { id: userRow.id, username: userRow.username, role: sanitizeRole(userRow.role) };
    const auth = generateToken(user);
    res.json({ user, token: auth.token, expiresAt: auth.expiresAt, expiresIn: auth.expiresIn });
  });
});

// РўРµРєСѓС‰РёР№ РїРѕР»СЊР·РѕРІР°С‚РµР»СЊ
app.get('/auth/me', authenticateToken, (req, res) => {
  res.json({ id: req.user.id, username: req.user.username, role: req.user.role });
});

app.get('/admin/users', authenticateToken, authorizeRoles('admin'), (req, res) => {
  db.query('SELECT id, username, role FROM users ORDER BY id DESC', (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    res.json({ users: rows || [] });
  });
});

app.patch('/admin/users/:id/role', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const userId = Number(req.params.id);
  const nextRole = sanitizeRole(req.body?.role);
  if (!userId || !Number.isFinite(userId)) {
    return res.status(400).json({ message: 'Invalid user id' });
  }
  db.query('UPDATE users SET role = ? WHERE id = ?', [nextRole, userId], (err, result) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (!result?.affectedRows) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'Role updated', userId, role: nextRole });
  });
});

// РћР±РЅРѕРІР»РµРЅРёРµ РїСЂРѕС„РёР»СЏ РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ (username, password)
app.put('/auth/me', authenticateToken, async (req, res) => {
  try {
    const { username, password } = req.body;
    const userId = req.user.id;

    if (!username && !password) return res.status(400).json({ message: 'РќРµС‡РµРіРѕ РѕР±РЅРѕРІР»СЏС‚СЊ' });

    // Р•СЃР»Рё СЃРјРµРЅР° username вЂ” РїСЂРѕРІРµСЂРёРј СѓРЅРёРєР°Р»СЊРЅРѕСЃС‚СЊ
    if (username) {
      db.query('SELECT id FROM users WHERE username = ? AND id != ?', [username, userId], async (err, rows) => {
        if (err) return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
        if (rows.length > 0) return res.status(409).json({ message: 'Р›РѕРіРёРЅ СѓР¶Рµ Р·Р°РЅСЏС‚' });
        // РћР±РЅРѕРІРёРј username (Рё РїР°СЂРѕР»СЊ РЅРёР¶Рµ, РµСЃР»Рё РµСЃС‚СЊ)
        const finishUpdate = async () => {
          if (password) {
            if (String(password).length < 8) return res.status(400).json({ message: 'РџР°СЂРѕР»СЊ РґРѕР»Р¶РµРЅ Р±С‹С‚СЊ РЅРµ РјРµРЅРµРµ 8 СЃРёРјРІРѕР»РѕРІ' });
            const hash = await bcrypt.hash(password, 10);
            db.query('UPDATE users SET username = ?, password = ? WHERE id = ?', [username, hash, userId], (err2) => {
              if (err2) return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
              return res.json({ message: 'РџСЂРѕС„РёР»СЊ РѕР±РЅРѕРІР»С‘РЅ', username });
            });
          } else {
            db.query('UPDATE users SET username = ? WHERE id = ?', [username, userId], (err2) => {
              if (err2) return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
              return res.json({ message: 'РџСЂРѕС„РёР»СЊ РѕР±РЅРѕРІР»С‘РЅ', username });
            });
          }
        };
        finishUpdate();
      });
      return;
    }

    // РўРѕР»СЊРєРѕ РїР°СЂРѕР»СЊ
    if (password) {
      if (String(password).length < 8) return res.status(400).json({ message: 'РџР°СЂРѕР»СЊ РґРѕР»Р¶РµРЅ Р±С‹С‚СЊ РЅРµ РјРµРЅРµРµ 8 СЃРёРјРІРѕР»РѕРІ' });
      const hash = await bcrypt.hash(password, 10);
      db.query('UPDATE users SET password = ? WHERE id = ?', [hash, userId], (err) => {
        if (err) return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
        return res.json({ message: 'РџР°СЂРѕР»СЊ РѕР±РЅРѕРІР»С‘РЅ' });
      });
      return;
    }
  } catch (e) {
    console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё РїСЂРѕС„РёР»СЏ:', e);
    res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
  }
});

// Р“РµРЅРµСЂР°С†РёСЏ СЃСЃС‹Р»РєРё РґР»СЏ РїРѕРґРєР»СЋС‡РµРЅРёСЏ Telegram: РІРѕР·РІСЂР°С‰Р°РµС‚ СЃСЃС‹Р»РєСѓ СЃ С‚РѕРєРµРЅРѕРј РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ
app.get('/auth/telegram-link', authenticateToken, (req, res) => {
  try {
    const token = (req.headers['authorization'] || '').startsWith('Bearer ') ? req.headers['authorization'].slice(7) : '';
    const botName = process.env.TELEGRAM_BOT_USERNAME || null;
    if (!botName) {
      return res.status(500).json({ message: 'Telegram bot username not configured on server' });
    }
    const link = `https://t.me/${botName}?start=${encodeURIComponent(token)}`;
    res.json({ link });
  } catch (e) {
    res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
  }
});

// --- Р’СЃРїРѕРјРѕРіР°С‚РµР»СЊРЅС‹Рµ С„СѓРЅРєС†РёРё РґР»СЏ С„РёРЅР°РЅСЃРѕРІС‹С… РѕРїРµСЂР°С†РёР№ ---
// РЎРѕР·РґР°С‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ РѕРїРµСЂР°С†РёСЋ РґР»СЏ Р·Р°РґР°С‡Рё
function createFinanceOperation(userId, financeType, financeAmount, financeCategory, dueDate, taskTitle, callback) {
  if (!financeType || !financeAmount || financeAmount <= 0) {
    return callback(null); // РЅРµС‚ С„РёРЅР°РЅСЃР° РґР»СЏ СЌС‚РѕР№ Р·Р°РґР°С‡Рё
  }

  // РќР°Р№С‚Рё РёР»Рё СЃРѕР·РґР°С‚СЊ РєР°С‚РµРіРѕСЂРёСЋ
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [userId, financeCategory || 'Р”СЂСѓРіРѕРµ', financeType], (err, catResults) => {
    let categoryId = null;
    if (catResults && catResults.length > 0) {
      categoryId = catResults[0].id;
    }
    
    const insertOperationSql = 'INSERT INTO finance_operations (user_id, category_id, amount, type, date, comment) VALUES (?, ?, ?, ?, ?, ?)';
    const comment = `Р—Р°РґР°С‡Р°: ${taskTitle}`;
    const operationDate = dueDate || new Date().toISOString().split('T')[0];
    
    db.query(insertOperationSql, [userId, categoryId, financeAmount, financeType, operationDate, comment], (err, result) => {
      if (err) {
        console.error('РћС€РёР±РєР° РїСЂРё СЃРѕР·РґР°РЅРёРё С„РёРЅР°РЅСЃРѕРІРѕР№ РѕРїРµСЂР°С†РёРё:', err.message);
        return callback(null);
      }
      callback(result.insertId);
    });
  });
}

// РћР±РЅРѕРІРёС‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ РѕРїРµСЂР°С†РёСЋ
function updateFinanceOperation(userId, operationId, financeAmount, financeCategory, financeType, callback) {
  if (!operationId) return callback();
  
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [userId, financeCategory || 'Р”СЂСѓРіРѕРµ', financeType], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    
    const updateSql = 'UPDATE finance_operations SET amount = ?, category_id = ?, type = ? WHERE id = ? AND user_id = ?';
    db.query(updateSql, [financeAmount, categoryId, financeType, operationId, userId], (err, result) => {
      if (err) {
        console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё С„РёРЅР°РЅСЃРѕРІРѕР№ РѕРїРµСЂР°С†РёРё:', err.message);
      }
      callback();
    });
  });
}

// РЈРґР°Р»РёС‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ РѕРїРµСЂР°С†РёСЋ
function deleteFinanceOperation(userId, operationId, callback) {
  if (!operationId) return callback();
  
  const deleteSql = 'DELETE FROM finance_operations WHERE id = ? AND user_id = ?';
  db.query(deleteSql, [operationId, userId], (err) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё С„РёРЅР°РЅСЃРѕРІРѕР№ РѕРїРµСЂР°С†РёРё:', err.message);
    }
    callback();
  });
}

app.get('/tasks', authenticateToken, (req, res) => {
  const query = 'SELECT * FROM tasks WHERE user_id = ?';
  db.query(query, [req.user.id], (err, results) => {
    if (err) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');

    console.log("РЎС‹СЂС‹Рµ РґР°РЅРЅС‹Рµ РёР· Р‘Р”:", results);

    const formattedResults = results.map((task) => ({
      id: task.id,
      title: task.title,
      dueDate: task.due_date,
      startTime: task.start_time,
      endTime: task.end_time,
      category: task.category,
      projectId: task.project_id || null,
      completed: !!task.completed,
      financeType: task.finance_type,
      financeAmount: task.finance_amount,
      financeCategory: task.finance_category,
      financeOperationId: task.finance_operation_id,
      financeGoalId: task.finance_goal_id
    }));

    console.log("РћС‚РїСЂР°РІР»СЏРµРј РєР»РёРµРЅС‚Сѓ:", formattedResults);
    res.json(formattedResults);
  });
});

app.post('/tasks', authenticateToken, (req, res) => {
  const { title, dueDate, startTime, endTime, category, financeType, financeAmount, financeCategory, projectId } = req.body;

  const userId = req.user.id;
  // allow optional project association
  const query = `
    INSERT INTO tasks 
    (title, due_date, start_time, end_time, category, user_id, finance_type, finance_amount, finance_category, project_id) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const dbCategory = category && String(category).trim() !== '' ? category : null;
  const dbStart = startTime && String(startTime).trim() !== '' ? startTime : '00:00:00';
  const dbEnd = endTime && String(endTime).trim() !== '' ? endTime : '00:00:00';
  const dbFinanceType = financeType && String(financeType).trim() !== '' ? financeType : null;
  const dbFinanceAmount = financeAmount && !isNaN(financeAmount) && financeAmount > 0 ? parseFloat(financeAmount) : null;
  const dbFinanceCategory = financeCategory && String(financeCategory).trim() !== '' ? financeCategory : null;
  const dbProjectId = projectId && !isNaN(projectId) ? projectId : null;

  db.query(query, [title, dueDate, dbStart, dbEnd, dbCategory, userId, dbFinanceType, dbFinanceAmount, dbFinanceCategory, dbProjectId], (err, result) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
      return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
    }

    res.status(201).json({
      id: result.insertId,
      title,
      dueDate,
      startTime: dbStart,
      endTime: dbEnd,
      category: dbCategory,
      completed: false,
      financeType: dbFinanceType,
      financeAmount: dbFinanceAmount,
      financeCategory: dbFinanceCategory,
      projectId: dbProjectId,
      financeOperationId: null
    });
  });
});

app.delete('/tasks/:id', authenticateToken, (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    console.error('РќРµРєРѕСЂСЂРµРєС‚РЅС‹Р№ id Р·Р°РґР°С‡Рё:', req.params.id);
    return res.status(400).json({ message: 'РќРµРєРѕСЂСЂРµРєС‚РЅС‹Р№ id Р·Р°РґР°С‡Рё' });
  }
  console.log('DELETE /tasks/:id', id);
  
  // РЎРЅР°С‡Р°Р»Р° РїРѕР»СѓС‡РёС‚СЊ Р·Р°РґР°С‡Сѓ РґР»СЏ СѓРґР°Р»РµРЅРёСЏ С„РёРЅР°РЅСЃРѕРІРѕР№ РѕРїРµСЂР°С†РёРё
  const getTaskSql = 'SELECT finance_operation_id FROM tasks WHERE id = ? AND user_id = ?';
  db.query(getTaskSql, [id, req.user.id], (err, results) => {
    if (err || !results.length) {
      console.error('РћС€РёР±РєР° РїСЂРё РїРѕР»СѓС‡РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
      return res.status(404).json({ message: 'Р—Р°РґР°С‡Р° РЅРµ РЅР°Р№РґРµРЅР°' });
    }
    
    const financeOperationId = results[0].finance_operation_id;
    
    // РЈРґР°Р»РёС‚СЊ СЃР°РјСѓ Р·Р°РґР°С‡Сѓ
    const query = 'DELETE FROM tasks WHERE id = ? AND user_id = ?';
    db.query(query, [id, req.user.id], (err, result) => {
      if (err) {
        console.error('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
        return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
      }
      if (result.affectedRows === 0) {
        console.warn('Р—Р°РґР°С‡Р° РЅРµ РЅР°Р№РґРµРЅР° РґР»СЏ СѓРґР°Р»РµРЅРёСЏ. id:', id);
        return res.status(404).json({ message: 'Р—Р°РґР°С‡Р° РЅРµ РЅР°Р№РґРµРЅР°' });
      }
      
      // РЈРґР°Р»РёС‚СЊ СЃРІСЏР·Р°РЅРЅСѓСЋ С„РёРЅР°РЅСЃРѕРІСѓСЋ РѕРїРµСЂР°С†РёСЋ
      if (financeOperationId) {
        deleteFinanceOperation(req.user.id, financeOperationId, () => {
          res.json({ message: 'Р—Р°РґР°С‡Р° Рё РµС‘ С„РёРЅР°РЅСЃРѕРІР°СЏ РѕРїРµСЂР°С†РёСЏ СѓСЃРїРµС€РЅРѕ СѓРґР°Р»РµРЅС‹' });
        });
      } else {
        res.json({ message: 'Р—Р°РґР°С‡Р° СѓСЃРїРµС€РЅРѕ СѓРґР°Р»РµРЅР°' });
      }
    });
  });
});

app.put('/tasks/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  let { title, dueDate, startTime, endTime, category, completed, financeType, financeAmount, financeCategory } = req.body;

  // Р“Р°СЂР°РЅС‚РёСЂСѓРµРј, С‡С‚Рѕ РѕР±СЏР·Р°С‚РµР»СЊРЅС‹Рµ РїРѕР»СЏ РЅРµ null Рё РЅРµ undefined
  if (!title) title = '';
  if (!dueDate) dueDate = '1970-01-01';
  if (typeof startTime === 'undefined') startTime = null;
  if (typeof endTime === 'undefined') endTime = null;
  if (typeof category === 'undefined') category = null;
  if (typeof completed === 'undefined' || completed === null) completed = 0;

  console.log(`РћР±РЅРѕРІР»РµРЅРёРµ Р·Р°РґР°С‡Рё СЃ ID ${id}:`, { title, dueDate, startTime, endTime, category, completed, financeType, financeAmount, financeCategory });

  // РЎРЅР°С‡Р°Р»Р° РїРѕР»СѓС‡РёС‚СЊ С‚РµРєСѓС‰СѓСЋ Р·Р°РґР°С‡Сѓ
  const getTaskSql = 'SELECT * FROM tasks WHERE id = ? AND user_id = ?';
  db.query(getTaskSql, [id, req.user.id], (err, results) => {
    if (err || !results.length) {
      console.error('РћС€РёР±РєР° РїСЂРё РїРѕР»СѓС‡РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
      return res.status(404).json({ message: 'Р—Р°РґР°С‡Р° РЅРµ РЅР°Р№РґРµРЅР°' });
    }

    const oldTask = results[0];
    const wasCompleted = oldTask.completed;
    const nowCompleted = !!completed;
    const hasFinanceInfo = financeType && financeAmount && financeAmount > 0;

    let financeOperationId = oldTask.finance_operation_id;

    // РћР±РЅРѕРІРёС‚СЊ СЃР°РјСѓ Р·Р°РґР°С‡Сѓ
    const updateQuery = 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ?, notified = 0, finance_type = ?, finance_amount = ?, finance_category = ?, finance_operation_id = ? WHERE id = ? AND user_id = ?';

    const dbFinanceType = financeType && String(financeType).trim() !== '' ? financeType : null;
    const dbFinanceAmount = financeAmount && !isNaN(financeAmount) && financeAmount > 0 ? parseFloat(financeAmount) : null;
    const dbFinanceCategory = financeCategory && String(financeCategory).trim() !== '' ? financeCategory : null;

    if (!wasCompleted && nowCompleted && hasFinanceInfo) {
      // Р—Р°РґР°С‡Р° Р·Р°РІРµСЂС€РµРЅР° РІРїРµСЂРІС‹Рµ - СЃРѕР·РґР°С‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ РѕРїРµСЂР°С†РёСЋ
      createFinanceOperation(req.user.id, dbFinanceType, dbFinanceAmount, dbFinanceCategory, dueDate, title, (newOpId) => {
        financeOperationId = newOpId || null;
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
          if (err) {
            console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
            return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°', error: err.sqlMessage });
          }
          console.log(`Р—Р°РґР°С‡Р° СЃ ID ${id} СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР° СЃ С„РёРЅР°РЅСЃРѕРІРѕР№ РѕРїРµСЂР°С†РёРµР№ ${financeOperationId}`);
          res.json({ 
            message: 'Р—Р°РґР°С‡Р° СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°',
            updatedTask: {
              id: parseInt(id),
              title,
              dueDate,
              startTime,
              endTime,
              category,
              completed,
              financeType: dbFinanceType,
              financeAmount: dbFinanceAmount,
              financeCategory: dbFinanceCategory,
              financeOperationId
            }
          });
        });
      });
    } else if (wasCompleted && nowCompleted && hasFinanceInfo && financeOperationId) {
      // Р—Р°РґР°С‡Р° РѕСЃС‚Р°С‘С‚СЃСЏ РІС‹РїРѕР»РЅРµРЅРЅРѕР№ - РѕР±РЅРѕРІРёС‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ РѕРїРµСЂР°С†РёСЋ
      updateFinanceOperation(req.user.id, financeOperationId, dbFinanceAmount, dbFinanceCategory, dbFinanceType, () => {
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
          if (err) {
            console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
            return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°', error: err.sqlMessage });
          }
          console.log(`Р—Р°РґР°С‡Р° СЃ ID ${id} СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°`);
          res.json({ 
            message: 'Р—Р°РґР°С‡Р° СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°',
            updatedTask: {
              id: parseInt(id),
              title,
              dueDate,
              startTime,
              endTime,
              category,
              completed,
              financeType: dbFinanceType,
              financeAmount: dbFinanceAmount,
              financeCategory: dbFinanceCategory,
              financeOperationId
            }
          });
        });
      });
    } else if (wasCompleted && !nowCompleted && financeOperationId) {
      // Р—Р°РґР°С‡Р° РѕС‚РјРµС‡РµРЅР° РєР°Рє РЅРµ РІС‹РїРѕР»РЅРµРЅРЅР°СЏ - СѓРґР°Р»РёС‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ РѕРїРµСЂР°С†РёСЋ
      deleteFinanceOperation(req.user.id, financeOperationId, () => {
        financeOperationId = null;
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, null, id, req.user.id], (err) => {
          if (err) {
            console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
            return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°', error: err.sqlMessage });
          }
          console.log(`Р—Р°РґР°С‡Р° СЃ ID ${id} РѕС‚РјРµС‡РµРЅР° РєР°Рє РЅРµ РІС‹РїРѕР»РЅРµРЅРЅР°СЏ Рё С„РёРЅР°РЅСЃРѕРІР°СЏ РѕРїРµСЂР°С†РёСЏ СѓРґР°Р»РµРЅР°`);
          res.json({ 
            message: 'Р—Р°РґР°С‡Р° СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°',
            updatedTask: {
              id: parseInt(id),
              title,
              dueDate,
              startTime,
              endTime,
              category,
              completed,
              financeType: dbFinanceType,
              financeAmount: dbFinanceAmount,
              financeCategory: dbFinanceCategory,
              financeOperationId: null
            }
          });
        });
      });
    } else {
      // РЎС‚Р°РЅРґР°СЂС‚РЅРѕРµ РѕР±РЅРѕРІР»РµРЅРёРµ Р±РµР· РёР·РјРµРЅРµРЅРёСЏ С„РёРЅР°РЅСЃРѕРІРѕР№ РѕРїРµСЂР°С†РёРё
      db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
        if (err) {
          console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
          return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°', error: err.sqlMessage });
        }
        console.log(`Р—Р°РґР°С‡Р° СЃ ID ${id} СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°`);
        res.json({ 
          message: 'Р—Р°РґР°С‡Р° СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°',
          updatedTask: {
            id: parseInt(id),
            title,
            dueDate,
            startTime,
            endTime,
            category,
            completed,
            financeType: dbFinanceType,
            financeAmount: dbFinanceAmount,
            financeCategory: dbFinanceCategory,
            financeOperationId
          }
        });
      });
    }
  });
});

app.patch('/tasks/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  let { title, dueDate, startTime, endTime, category, completed, financeType, financeAmount, financeCategory } = req.body;

  // Р“Р°СЂР°РЅС‚РёСЂСѓРµРј, С‡С‚Рѕ РѕР±СЏР·Р°С‚РµР»СЊРЅС‹Рµ РїРѕР»СЏ РЅРµ null Рё РЅРµ undefined
  if (!title) title = '';
  if (!dueDate) dueDate = '1970-01-01';
  if (typeof startTime === 'undefined') startTime = null;
  if (typeof endTime === 'undefined') endTime = null;
  if (typeof category === 'undefined') category = null;
  if (typeof completed === 'undefined' || completed === null) completed = 0;

  console.log(`PATCH Р·Р°РґР°С‡Рё СЃ ID ${id}:`, { title, dueDate, startTime, endTime, category, completed, financeType, financeAmount, financeCategory });

  // РЎРЅР°С‡Р°Р»Р° РїРѕР»СѓС‡РёС‚СЊ С‚РµРєСѓС‰СѓСЋ Р·Р°РґР°С‡Сѓ
  const getTaskSql = 'SELECT * FROM tasks WHERE id = ? AND user_id = ?';
  db.query(getTaskSql, [id, req.user.id], (err, results) => {
    if (err || !results.length) {
      console.error('РћС€РёР±РєР° РїСЂРё РїРѕР»СѓС‡РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
      return res.status(404).json({ message: 'Р—Р°РґР°С‡Р° РЅРµ РЅР°Р№РґРµРЅР°' });
    }

    const oldTask = results[0];
    const wasCompleted = oldTask.completed;
    const nowCompleted = !!completed;
    const hasFinanceInfo = financeType && financeAmount && financeAmount > 0;

    let financeOperationId = oldTask.finance_operation_id;

    // РћР±РЅРѕРІРёС‚СЊ СЃР°РјСѓ Р·Р°РґР°С‡Сѓ
    const updateQuery = 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ?, finance_type = ?, finance_amount = ?, finance_category = ?, finance_operation_id = ? WHERE id = ? AND user_id = ?';

    const dbFinanceType = financeType && String(financeType).trim() !== '' ? financeType : null;
    const dbFinanceAmount = financeAmount && !isNaN(financeAmount) && financeAmount > 0 ? parseFloat(financeAmount) : null;
    const dbFinanceCategory = financeCategory && String(financeCategory).trim() !== '' ? financeCategory : null;

    // Р›РѕРіРёРєР° РґР»СЏ С„РёРЅР°РЅСЃРѕРІС‹С… РѕРїРµСЂР°С†РёР№:
    // 1. Р•СЃР»Рё Р·Р°РґР°С‡Р° Р±С‹Р»Р° РЅРµ РІС‹РїРѕР»РЅРµРЅР°, Р° С‚РµРїРµСЂСЊ РІС‹РїРѕР»РЅРµРЅР° - СЃРѕР·РґР°С‚СЊ РѕРїРµСЂР°С†РёСЋ
    // 2. Р•СЃР»Рё Р·Р°РґР°С‡Р° Р±С‹Р»Р° РІС‹РїРѕР»РЅРµРЅР° Рё РѕСЃС‚Р°С‘С‚СЃСЏ РІС‹РїРѕР»РЅРµРЅРЅРѕР№ - РѕР±РЅРѕРІРёС‚СЊ РѕРїРµСЂР°С†РёСЋ
    // 3. Р•СЃР»Рё Р·Р°РґР°С‡Р° Р±С‹Р»Р° РІС‹РїРѕР»РЅРµРЅР°, Р° С‚РµРїРµСЂСЊ РЅРµ РІС‹РїРѕР»РЅРµРЅР° - СѓРґР°Р»РёС‚СЊ РѕРїРµСЂР°С†РёСЋ
    // 4. Р•СЃР»Рё РЅРµС‚ С„РёРЅР°РЅСЃРѕРІРѕР№ РёРЅС„РѕСЂРјР°С†РёРё - СѓРґР°Р»РёС‚СЊ РѕРїРµСЂР°С†РёСЋ (РµСЃР»Рё Р±С‹Р»Р°)

    if (!wasCompleted && nowCompleted && hasFinanceInfo) {
      // Р—Р°РґР°С‡Р° Р·Р°РІРµСЂС€РµРЅР° РІРїРµСЂРІС‹Рµ - СЃРѕР·РґР°С‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ РѕРїРµСЂР°С†РёСЋ
      createFinanceOperation(req.user.id, dbFinanceType, dbFinanceAmount, dbFinanceCategory, dueDate, title, (newOpId) => {
        financeOperationId = newOpId || null;
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
          if (err) {
            console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
            return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°', error: err.sqlMessage });
          }
          console.log(`Р—Р°РґР°С‡Р° СЃ ID ${id} СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР° СЃ С„РёРЅР°РЅСЃРѕРІРѕР№ РѕРїРµСЂР°С†РёРµР№ ${financeOperationId}`);
          res.json({
            message: 'Р—Р°РґР°С‡Р° СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°',
            updatedTask: {
              id: parseInt(id),
              title,
              dueDate,
              startTime,
              endTime,
              category,
              completed,
              financeType: dbFinanceType,
              financeAmount: dbFinanceAmount,
              financeCategory: dbFinanceCategory,
              financeOperationId
            }
          });
        });
      });
    } else if (wasCompleted && nowCompleted && hasFinanceInfo && financeOperationId) {
      // Р—Р°РґР°С‡Р° РѕСЃС‚Р°С‘С‚СЃСЏ РІС‹РїРѕР»РЅРµРЅРЅРѕР№ - РѕР±РЅРѕРІРёС‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ РѕРїРµСЂР°С†РёСЋ
      updateFinanceOperation(req.user.id, financeOperationId, dbFinanceAmount, dbFinanceCategory, dbFinanceType, () => {
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
          if (err) {
            console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
            return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°', error: err.sqlMessage });
          }
          console.log(`Р—Р°РґР°С‡Р° СЃ ID ${id} СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°`);
          res.json({
            message: 'Р—Р°РґР°С‡Р° СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°',
            updatedTask: {
              id: parseInt(id),
              title,
              dueDate,
              startTime,
              endTime,
              category,
              completed,
              financeType: dbFinanceType,
              financeAmount: dbFinanceAmount,
              financeCategory: dbFinanceCategory,
              financeOperationId
            }
          });
        });
      });
    } else if (wasCompleted && !nowCompleted && financeOperationId) {
      // Р—Р°РґР°С‡Р° РѕС‚РјРµС‡РµРЅР° РєР°Рє РЅРµ РІС‹РїРѕР»РЅРµРЅРЅР°СЏ - СѓРґР°Р»РёС‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ РѕРїРµСЂР°С†РёСЋ
      deleteFinanceOperation(req.user.id, financeOperationId, () => {
        financeOperationId = null;
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, null, id, req.user.id], (err) => {
          if (err) {
            console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
            return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°', error: err.sqlMessage });
          }
          console.log(`Р—Р°РґР°С‡Р° СЃ ID ${id} РѕС‚РјРµС‡РµРЅР° РєР°Рє РЅРµ РІС‹РїРѕР»РЅРµРЅРЅР°СЏ Рё С„РёРЅР°РЅСЃРѕРІР°СЏ РѕРїРµСЂР°С†РёСЏ СѓРґР°Р»РµРЅР°`);
          res.json({
            message: 'Р—Р°РґР°С‡Р° СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°',
            updatedTask: {
              id: parseInt(id),
              title,
              dueDate,
              startTime,
              endTime,
              category,
              completed,
              financeType: dbFinanceType,
              financeAmount: dbFinanceAmount,
              financeCategory: dbFinanceCategory,
              financeOperationId: null
            }
          });
        });
      });
    } else {
      // РЎС‚Р°РЅРґР°СЂС‚РЅРѕРµ РѕР±РЅРѕРІР»РµРЅРёРµ Р±РµР· РёР·РјРµРЅРµРЅРёСЏ С„РёРЅР°РЅСЃРѕРІРѕР№ РѕРїРµСЂР°С†РёРё
      db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
        if (err) {
          console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё Р·Р°РґР°С‡Рё:', err);
          return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°', error: err.sqlMessage });
        }
        console.log(`Р—Р°РґР°С‡Р° СЃ ID ${id} СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°`);
        res.json({
          message: 'Р—Р°РґР°С‡Р° СѓСЃРїРµС€РЅРѕ РѕР±РЅРѕРІР»РµРЅР°',
          updatedTask: {
            id: parseInt(id),
            title,
            dueDate,
            startTime,
            endTime,
            category,
            completed,
            financeType: dbFinanceType,
            financeAmount: dbFinanceAmount,
            financeCategory: dbFinanceCategory,
            financeOperationId
          }
        });
      });
    }
  });
});


// --- РџСЂРѕРµРєС‚С‹ ---

// РџРѕР»СѓС‡РёС‚СЊ СЃРїРёСЃРѕРє РїСЂРѕРµРєС‚РѕРІ СЃ Р°РіСЂРµРіРёСЂРѕРІР°РЅРЅС‹РјРё СЃС‚Р°С‚РёСЃС‚РёРєР°РјРё
app.get('/projects', authenticateToken, (req, res) => {
  const sql = `
    SELECT
      p.id, p.name, p.description, p.status,
      (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.user_id = ?) as taskCount,
      -- С‡РёСЃР»Рѕ Р·Р°РІРµСЂС€С‘РЅРЅС‹С… Р·Р°РґР°С‡ РІР»РёСЏРµС‚ РЅР° РїСЂРѕРіСЂРµСЃСЃ
      (SELECT COALESCE(SUM(CASE WHEN t.completed = 1 THEN 1 ELSE 0 END),0) FROM tasks t WHERE t.project_id = p.id AND t.user_id = ?) as completedCount,
      (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id AND n.user_id = ?) as noteCount,
      (SELECT COALESCE(SUM(CASE WHEN f.type = 'income' THEN ABS(f.amount) ELSE 0 END),0) FROM finance_operations f WHERE f.project_id = p.id AND f.user_id = ?) as totalIncome,
      (SELECT COALESCE(SUM(CASE WHEN f.type = 'expense' THEN ABS(f.amount) ELSE 0 END),0) FROM finance_operations f WHERE f.project_id = p.id AND f.user_id = ?) as totalExpense
    FROM projects p
    WHERE p.user_id = ?
  `;
  const userId = req.user.id;
  db.query(sql, [userId, userId, userId, userId, userId, userId], (err, results) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РїРѕР»СѓС‡РµРЅРёРё РїСЂРѕРµРєС‚РѕРІ:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    const projects = (results || []).map(r => ({
      ...r,
      totalIncome: r.totalIncome || 0,
      totalExpense: r.totalExpense || 0,
      profit: (r.totalIncome || 0) - (r.totalExpense || 0),
      // С‡С‚РѕР±С‹ РєР»РёРµРЅС‚ РЅРµ Р»РѕРјР°Р»СЃСЏ
      totalTasks: r.taskCount || 0,
      completedTasks: r.completedCount || 0
    }));
    res.json(projects);
  });
});

// РЎРѕР·РґР°С‚СЊ РЅРѕРІС‹Р№ РїСЂРѕРµРєС‚
app.post('/projects', authenticateToken, (req, res) => {
  const { name, description } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'РќР°Р·РІР°РЅРёРµ РїСЂРѕРµРєС‚Р° РѕР±СЏР·Р°С‚РµР»СЊРЅРѕ' });
  }
  const userId = req.user.id;
  const sql = 'INSERT INTO projects (user_id, name, description, status) VALUES (?, ?, ?, ?)';
  db.query(sql, [userId, name, description || '', 'active'], (err, result) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё СЃРѕР·РґР°РЅРёРё РїСЂРѕРµРєС‚Р°:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    res.status(201).json({ id: result.insertId, user_id: userId, name, description: description || '', status: 'active', taskCount:0, noteCount:0, totalIncome:0, totalExpense:0, profit:0 });
  });
});

// РћР±РЅРѕРІРёС‚СЊ РїСЂРѕРµРєС‚
app.put('/projects/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { name, description, status } = req.body;
  const updates = [];
  const params = [];
  if (typeof name !== 'undefined') { updates.push('name = ?'); params.push(name); }
  if (typeof description !== 'undefined') { updates.push('description = ?'); params.push(description); }
  if (typeof status !== 'undefined') { updates.push('status = ?'); params.push(status); }
  if (updates.length === 0) return res.status(400).json({ message: 'РќРµС‡РµРіРѕ РѕР±РЅРѕРІР»СЏС‚СЊ' });
  const sql = `UPDATE projects SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`;
  params.push(id, req.user.id);
  db.query(sql, params, (err, result) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё РїСЂРѕРµРєС‚Р°:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    if (result.affectedRows === 0) return res.status(404).json({ message: 'РџСЂРѕРµРєС‚ РЅРµ РЅР°Р№РґРµРЅ' });
    res.json({ message: 'РџСЂРѕРµРєС‚ РѕР±РЅРѕРІР»С‘РЅ' });
  });
});

// РЈРґР°Р»РёС‚СЊ РїСЂРѕРµРєС‚ Рё РѕС‚РІСЏР·Р°С‚СЊ СЃРІСЏР·Р°РЅРЅС‹Рµ СЃСѓС‰РЅРѕСЃС‚Рё
app.delete('/projects/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  // РѕС‚РІСЏР·Р°С‚СЊ Р·Р°РґР°С‡Рё, Р·Р°РјРµС‚РєРё, С„РёРЅР°РЅСЃС‹
  db.query('UPDATE tasks SET project_id = NULL WHERE project_id = ? AND user_id = ?', [id, userId], (err) => {
    if (err) console.error('РћС€РёР±РєР° РїСЂРё РѕС‚РІСЏР·РєРµ Р·Р°РґР°С‡:', err.message);
    db.query('UPDATE notes SET project_id = NULL WHERE project_id = ? AND user_id = ?', [id, userId], (err2) => {
      if (err2) console.error('РћС€РёР±РєР° РїСЂРё РѕС‚РІСЏР·РєРµ Р·Р°РјРµС‚РѕРє:', err2.message);
      db.query('UPDATE finance_operations SET project_id = NULL WHERE project_id = ? AND user_id = ?', [id, userId], (err3) => {
        if (err3) console.error('РћС€РёР±РєР° РїСЂРё РѕС‚РІСЏР·РєРµ С„РёРЅР°РЅСЃРѕРІ:', err3.message);
        db.query('DELETE FROM projects WHERE id = ? AND user_id = ?', [id, userId], (err4, result) => {
          if (err4) {
            console.error('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё РїСЂРѕРµРєС‚Р°:', err4.message);
            return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
          }
          if (result.affectedRows === 0) return res.status(404).json({ message: 'РџСЂРѕРµРєС‚ РЅРµ РЅР°Р№РґРµРЅ' });
          return res.json({ message: 'РџСЂРѕРµРєС‚ СѓРґР°Р»С‘РЅ' });
        });
      });
    });
  });
});

// Р”РµС‚Р°Р»Рё РїСЂРѕРµРєС‚Р° (Р·Р°РґР°С‡Рё, Р·Р°РјРµС‚РєРё, С„РёРЅР°РЅСЃС‹)
app.get('/projects/:id/details', authenticateToken, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const details = {};
  const tasksSql = 'SELECT id, title, due_date AS dueDate, start_time AS startTime, end_time AS endTime, category, completed FROM tasks WHERE project_id = ? AND user_id = ?';
  const notesSql = 'SELECT id, title, text, category FROM notes WHERE project_id = ? AND user_id = ?';
  const financeSql = `SELECT fo.id, fo.amount, fo.type, fo.date, fo.comment, fc.name as category
                      FROM finance_operations fo
                      LEFT JOIN finance_categories fc ON fc.id = fo.category_id
                      WHERE fo.project_id = ? AND fo.user_id = ? ORDER BY fo.date DESC`;
  db.query(tasksSql, [id, userId], (err, tasks) => {
    if (err) return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    details.tasks = tasks || [];
    db.query(notesSql, [id, userId], (err2, notes) => {
      if (err2) return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
      details.notes = notes || [];
      db.query(financeSql, [id, userId], (err3, finances) => {
        if (err3) return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
        details.finances = finances || [];
        res.json(details);
      });
    });
  });
});

// Р”РѕР±Р°РІР»РµРЅРёРµ Р·Р°РґР°С‡Рё РІ РїСЂРѕРµРєС‚
app.post('/projects/:id/tasks', authenticateToken, (req, res) => {
  const projectId = req.params.id;
  const { title, dueDate, category, startTime, endTime } = req.body;
  const userId = req.user.id;
  const dbCategory = category && String(category).trim() !== '' ? category : null;
  const dbStart = startTime && String(startTime).trim() !== '' ? startTime : '00:00:00';
  const dbEnd = endTime && String(endTime).trim() !== '' ? endTime : '00:00:00';
  const sql = `INSERT INTO tasks (title, due_date, start_time, end_time, category, user_id, project_id) VALUES (?, ?, ?, ?, ?, ?, ?)`;
  db.query(sql, [title, dueDate, dbStart, dbEnd, dbCategory, userId, projectId], (err, result) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё Р·Р°РґР°С‡Рё РІ РїСЂРѕРµРєС‚:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    res.status(201).json({ id: result.insertId, title, dueDate, startTime: dbStart, endTime: dbEnd, category: dbCategory, completed: false, projectId });
  });
});

// Р”РѕР±Р°РІР»РµРЅРёРµ С„РёРЅР°РЅСЃРѕРІРѕР№ РѕРїРµСЂР°С†РёРё РІ РїСЂРѕРµРєС‚
app.post('/projects/:id/finance', authenticateToken, (req, res) => {
  const projectId = req.params.id;
  const { type, amount, date, comment, category } = req.body;
  const userId = req.user.id;
  if (!amount || !type || !date) {
    return res.status(400).json({ message: 'РЎСѓРјРјР°, С‚РёРї Рё РґР°С‚Р° РѕР±СЏР·Р°С‚РµР»СЊРЅС‹' });
  }
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [userId, category || 'Р”СЂСѓРіРѕРµ', type], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    const sql = 'INSERT INTO finance_operations (user_id, category_id, amount, type, date, comment, project_id) VALUES (?, ?, ?, ?, ?, ?, ?)';
    db.query(sql, [userId, categoryId, Math.abs(amount), type, date, comment || '', projectId], (err2, result) => {
      if (err2) {
        console.error('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РѕРїРµСЂР°С†РёРё РІ РїСЂРѕРµРєС‚:', err2.message);
        return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
      }
      res.json({ id: result.insertId, amount: type === 'expense' ? -Math.abs(amount) : Math.abs(amount), type, date, comment: comment || '', category: category || 'Р”СЂСѓРіРѕРµ', projectId });
    });
  });
});

// Р”РѕР±Р°РІР»РµРЅРёРµ Р·Р°РјРµС‚РєРё РІ РїСЂРѕРµРєС‚
app.post('/projects/:id/notes', authenticateToken, (req, res) => {
  const projectId = req.params.id;
  const { title, text, category } = req.body;
  const userId = req.user.id;
  const dbCategory = category && String(category).trim() !== '' ? category : null;
  const dbTitle = title && String(title).trim() !== '' ? title : null;
  const sql = 'INSERT INTO notes (title, text, category, user_id, project_id) VALUES (?, ?, ?, ?, ?)';
  db.query(sql, [dbTitle, text, dbCategory, userId, projectId], (err, result) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё Р·Р°РјРµС‚РєРё РІ РїСЂРѕРµРєС‚:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    // Get project name
    db.query('SELECT name FROM projects WHERE id = ?', [projectId], (err2, projResults) => {
      const projectName = (projResults && projResults.length) ? projResults[0].name : null;
      res.status(201).json({ id: result.insertId, title: dbTitle, text, category: dbCategory, projectId, projectName });
    });
  });
});

// --- РљР°С‚РµРіРѕСЂРёРё Р·Р°РґР°С‡ ---
app.get('/categories', authenticateToken, (req, res) => {
  db.query('SELECT * FROM categories WHERE user_id = ?', [req.user.id], (err, results) => {
    if (err) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
    res.json(results);
  });
});

app.post('/categories', authenticateToken, (req, res) => {
  const { name, color } = req.body;
  console.log('POST /categories:', { name, color, userId: req.user.id });
  
  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'РќР°Р·РІР°РЅРёРµ РєР°С‚РµРіРѕСЂРёРё РЅРµ РјРѕР¶РµС‚ Р±С‹С‚СЊ РїСѓСЃС‚С‹Рј' });
  }
  // РџСЂРѕРІРµСЂСЏРµРј РґСѓР±Р»РёСЂРѕРІР°РЅРёРµ - Р·Р°РіСЂСѓР¶Р°РµРј РІСЃРµ РєР°С‚РµРіРѕСЂРёРё РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ Рё РїСЂРѕРІРµСЂСЏРµРј РІ РєРѕРґРµ
  db.query('SELECT id, name FROM categories WHERE user_id = ?', [req.user.id], (err, results) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё Р·Р°РіСЂСѓР·РєРµ РєР°С‚РµРіРѕСЂРёР№:', err);
      return res.status(500).json({ message: 'РћС€РёР±РєР° РїСЂРё РїСЂРѕРІРµСЂРєРµ РґСѓР±Р»РёСЂРѕРІР°РЅРёСЏ' });
    }
    
    // РџСЂРѕРІРµСЂСЏРµРј РґСѓР±Р»РёСЂРѕРІР°РЅРёРµ case-insensitive
    const duplicate = results.find(cat => cat.name.toLowerCase() === name.toLowerCase());
    if (duplicate) {
      return res.status(409).json({ message: 'РљР°С‚РµРіРѕСЂРёСЏ СЃ С‚Р°РєРёРј РЅР°Р·РІР°РЅРёРµРј СѓР¶Рµ СЃСѓС‰РµСЃС‚РІСѓРµС‚' });
    }
    
    db.query('INSERT INTO categories (name, color, user_id) VALUES (?, ?, ?)', [name, color, req.user.id], (err, result) => {
      if (err) {
        console.error('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё:', err);
        return res.status(500).json({ message: 'РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё' });
      }
      console.log('РљР°С‚РµРіРѕСЂРёСЏ РґРѕР±Р°РІР»РµРЅР°:', { id: result.insertId, name, color });
      res.status(201).json({ id: result.insertId, name, color });
    });
  });
});

app.delete('/categories/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  // РџСЂРѕРІРµСЂСЏРµРј, С‡С‚Рѕ РєР°С‚РµРіРѕСЂРёСЏ РїСЂРёРЅР°РґР»РµР¶РёС‚ РїРѕР»СЊР·РѕРІР°С‚РµР»СЋ
  db.query('SELECT name FROM categories WHERE id = ? AND user_id = ?', [id, req.user.id], (err, results) => {
    if (err) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
    if (!results.length) return res.status(404).send('РљР°С‚РµРіРѕСЂРёСЏ РЅРµ РЅР°Р№РґРµРЅР°');
    const catName = results[0].name;
    // РЈРґР°Р»СЏРµРј Р·Р°РґР°С‡Рё СЌС‚РѕР№ РєР°С‚РµРіРѕСЂРёРё С‚РѕР»СЊРєРѕ С‚РµРєСѓС‰РµРіРѕ РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ
    db.query('DELETE FROM tasks WHERE category = ? AND user_id = ?', [catName, req.user.id], (err) => {
      if (err) return res.status(500).send('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё Р·Р°РґР°С‡ СЌС‚РѕР№ РєР°С‚РµРіРѕСЂРёРё');
      db.query('DELETE FROM categories WHERE id = ? AND user_id = ?', [id, req.user.id], (err) => {
        if (err) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
        res.json({ message: 'РљР°С‚РµРіРѕСЂРёСЏ Рё РІСЃРµ РµС‘ Р·Р°РґР°С‡Рё СѓРґР°Р»РµРЅС‹' });
      });
    });
  });
})

// --- РљР°С‚РµРіРѕСЂРёРё Р·Р°РјРµС‚РѕРє ---
app.get('/note-categories', authenticateToken, (req, res) => {
  db.query('SELECT * FROM note_categories WHERE user_id = ?', [req.user.id], (err, results) => {
    if (err) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
    res.json(results);
  });
});

app.post('/note-categories', authenticateToken, (req, res) => {
  const { name, color } = req.body;
  console.log('POST /note-categories:', { name, color, userId: req.user.id });
  
  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'РќР°Р·РІР°РЅРёРµ РєР°С‚РµРіРѕСЂРёРё РЅРµ РјРѕР¶РµС‚ Р±С‹С‚СЊ РїСѓСЃС‚С‹Рј' });
  }
  // РџСЂРѕРІРµСЂСЏРµРј РґСѓР±Р»РёСЂРѕРІР°РЅРёРµ - Р·Р°РіСЂСѓР¶Р°РµРј РІСЃРµ РєР°С‚РµРіРѕСЂРёРё РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ Рё РїСЂРѕРІРµСЂСЏРµРј РІ РєРѕРґРµ
  db.query('SELECT id, name FROM note_categories WHERE user_id = ?', [req.user.id], (err, results) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё Р·Р°РіСЂСѓР·РєРµ РєР°С‚РµРіРѕСЂРёР№ Р·Р°РјРµС‚РѕРє:', err);
      return res.status(500).json({ message: 'РћС€РёР±РєР° РїСЂРё РїСЂРѕРІРµСЂРєРµ РґСѓР±Р»РёСЂРѕРІР°РЅРёСЏ' });
    }
    
    // РџСЂРѕРІРµСЂСЏРµРј РґСѓР±Р»РёСЂРѕРІР°РЅРёРµ case-insensitive
    const duplicate = results.find(cat => cat.name.toLowerCase() === name.toLowerCase());
    if (duplicate) {
      return res.status(409).json({ message: 'РљР°С‚РµРіРѕСЂРёСЏ СЃ С‚Р°РєРёРј РЅР°Р·РІР°РЅРёРµРј СѓР¶Рµ СЃСѓС‰РµСЃС‚РІСѓРµС‚' });
    }
    
    db.query('INSERT INTO note_categories (name, color, user_id) VALUES (?, ?, ?)', [name, color, req.user.id], (err, result) => {
      if (err) {
        console.error('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё Р·Р°РјРµС‚РѕРє:', err);
        return res.status(500).json({ message: 'РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё' });
      }
      console.log('РљР°С‚РµРіРѕСЂРёСЏ Р·Р°РјРµС‚РѕРє РґРѕР±Р°РІР»РµРЅР°:', { id: result.insertId, name, color });
      res.status(201).json({ id: result.insertId, name, color });
    });
  });
});

app.delete('/note-categories/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  db.query('DELETE FROM note_categories WHERE id = ? AND user_id = ?', [id, req.user.id], (err, result) => {
    if (err) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
    if (result.affectedRows === 0) return res.status(404).json({ message: 'РљР°С‚РµРіРѕСЂРёСЏ Р·Р°РјРµС‚РѕРє РЅРµ РЅР°Р№РґРµРЅР°' });
    res.json({ message: 'РљР°С‚РµРіРѕСЂРёСЏ Р·Р°РјРµС‚РѕРє СѓРґР°Р»РµРЅР°' });
  });
});

// --- Р—Р°РјРµС‚РєРё ---
app.get('/notes', authenticateToken, (req, res) => {
  // include title column when returning notes, and project info if note is linked to a project
  db.query(`
    SELECT n.id, n.title, n.text, n.category, n.project_id, p.name as projectName
    FROM notes n
    LEFT JOIN projects p ON n.project_id = p.id AND p.user_id = ?
    WHERE n.user_id = ?
  `, [req.user.id, req.user.id], (err, results) => {
    if (err) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
    res.json(results);
  });
});

app.post('/notes', authenticateToken, (req, res) => {
  const { title, text, category } = req.body;
  const dbCategory = category && String(category).trim() !== '' ? category : null;
  const dbTitle = title && String(title).trim() !== '' ? title : null;
  db.query('INSERT INTO notes (title, text, category, user_id) VALUES (?, ?, ?, ?)', [dbTitle, text, dbCategory, req.user.id], (err, result) => {
    if (err) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
    res.status(201).json({ id: result.insertId, title: dbTitle, text, category: dbCategory });
  });
});

app.put('/notes/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { title, text, category } = req.body;
  db.query('UPDATE notes SET title = ?, text = ?, category = ? WHERE id = ? AND user_id = ?', [title, text, category, id, req.user.id], (err, result) => {
    if (err) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Р—Р°РјРµС‚РєР° РЅРµ РЅР°Р№РґРµРЅР°' });
    res.json({ message: 'Р—Р°РјРµС‚РєР° РѕР±РЅРѕРІР»РµРЅР°' });
  });
});

app.delete('/notes/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  db.query('DELETE FROM notes WHERE id = ? AND user_id = ?', [id, req.user.id], (err, result) => {
    if (err) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Р—Р°РјРµС‚РєР° РЅРµ РЅР°Р№РґРµРЅР°' });
    res.json({ message: 'Р—Р°РјРµС‚РєР° СѓРґР°Р»РµРЅР°' });
  });
});

// --- РќР°СЃС‚СЂРѕР№РєРё (С†РІРµС‚ С„РѕРЅР°) ---
app.get('/settings', authenticateToken, (req, res) => {
  db.query('SELECT * FROM settings WHERE user_id = ? LIMIT 1', [req.user.id], (err, results) => {
    if (err) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
    if (results && results.length > 0) {
      return res.json(results[0]);
    }
    // Р•СЃР»Рё РЅР°СЃС‚СЂРѕРµРє РЅРµС‚ вЂ” СЃРѕР·РґР°С‘Рј РґРµС„РѕР»С‚РЅС‹Рµ Рё РІРѕР·РІСЂР°С‰Р°РµРј
    db.query("SHOW COLUMNS FROM settings LIKE 'monthlyBudget'", (errc, colRes) => {
      if (errc) {
        // РЅРµ СѓРґР°Р»РѕСЃСЊ РїСЂРѕРІРµСЂРёС‚СЊ вЂ” РІСЃС‚Р°РІРёРј Р±Р°Р·РѕРІС‹Рµ РєРѕР»РѕРЅРєРё
        const defaultBg = '#ffffff';
        db.query(
          'INSERT INTO settings (user_id, backgroundColor, productivityBarColor) VALUES (?, ?, ?)',
          [req.user.id, defaultBg, null],
          (err2, result2) => {
            if (err2) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
            res.json({ id: result2.insertId, user_id: req.user.id, backgroundColor: defaultBg, productivityBarColor: null });
          }
        );
      } else {
        const hasMB = Array.isArray(colRes) && colRes.length > 0;
        const defaultBg = '#ffffff';
        if (hasMB) {
          const defaultMonthly = 40000;
          db.query(
            'INSERT INTO settings (user_id, backgroundColor, productivityBarColor, monthlyBudget) VALUES (?, ?, ?, ?)',
            [req.user.id, defaultBg, null, defaultMonthly],
            (err2, result2) => {
              if (err2) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
              res.json({ id: result2.insertId, user_id: req.user.id, backgroundColor: defaultBg, productivityBarColor: null, monthlyBudget: defaultMonthly });
            }
          );
        } else {
          const defaultBg2 = '#ffffff';
          db.query(
            'INSERT INTO settings (user_id, backgroundColor, productivityBarColor) VALUES (?, ?, ?)',
            [req.user.id, defaultBg2, null],
            (err2, result2) => {
              if (err2) return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
              res.json({ id: result2.insertId, user_id: req.user.id, backgroundColor: defaultBg2, productivityBarColor: null });
            }
          );
        }
      }
    });
  });
});

app.put('/settings', authenticateToken, (req, res) => {
  const { backgroundColor, productivityBarColor, monthlyBudget } = req.body;
  // РџСЂРѕРІРµСЂРёРј, РµСЃС‚СЊ Р»Рё РєРѕР»РѕРЅРєР° monthlyBudget
  db.query("SHOW COLUMNS FROM settings LIKE 'monthlyBudget'", (errc, colRes) => {
    const hasMB = !errc && Array.isArray(colRes) && colRes.length > 0;
    // РџРѕР»СѓС‡РёРј С‚РµРєСѓС‰РёРµ РЅР°СЃС‚СЂРѕР№РєРё, РµСЃР»Рё РµСЃС‚СЊ
    db.query('SELECT * FROM settings WHERE user_id = ? LIMIT 1', [req.user.id], (err, results) => {
      if (err) {
        console.error('РћС€РёР±РєР° РїСЂРё С‡С‚РµРЅРёРё РЅР°СЃС‚СЂРѕРµРє:', err.sqlMessage || err.message);
        return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
      }
      if (results && results.length > 0) {
        const cur = results[0];
        const newBg = typeof backgroundColor !== 'undefined' ? backgroundColor : (cur.backgroundColor || '#ffffff');
        const newBar = typeof productivityBarColor !== 'undefined' ? productivityBarColor : (cur.productivityBarColor || null);
        if (hasMB) {
          const newMB = typeof monthlyBudget !== 'undefined' ? monthlyBudget : (typeof cur.monthlyBudget !== 'undefined' && cur.monthlyBudget !== null ? cur.monthlyBudget : 40000);
          db.query('UPDATE settings SET backgroundColor = ?, productivityBarColor = ?, monthlyBudget = ? WHERE user_id = ?', [newBg, newBar, newMB, req.user.id], (err2) => {
            if (err2) {
              console.error('РћС€РёР±РєР° РїСЂРё СЃРѕС…СЂР°РЅРµРЅРёРё РЅР°СЃС‚СЂРѕРµРє:', err2.sqlMessage || err2.message);
              return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
            }
            res.json({ message: 'РќР°СЃС‚СЂРѕР№РєРё РѕР±РЅРѕРІР»РµРЅС‹' });
          });
        } else {
          db.query('UPDATE settings SET backgroundColor = ?, productivityBarColor = ? WHERE user_id = ?', [newBg, newBar, req.user.id], (err2) => {
            if (err2) {
              console.error('РћС€РёР±РєР° РїСЂРё СЃРѕС…СЂР°РЅРµРЅРёРё РЅР°СЃС‚СЂРѕРµРє:', err2.sqlMessage || err2.message);
              return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
            }
            res.json({ message: 'РќР°СЃС‚СЂРѕР№РєРё РѕР±РЅРѕРІР»РµРЅС‹' });
          });
        }
      } else {
        // РќРµС‚ СЃС‚СЂРѕРєРё вЂ” РІСЃС‚Р°РІРёРј РЅРѕРІСѓСЋ (СѓС‡РёС‚С‹РІР°СЏ РЅР°Р»РёС‡РёРµ РєРѕР»РѕРЅРєРё monthlyBudget)
        const bg = typeof backgroundColor !== 'undefined' ? backgroundColor : '#ffffff';
        const bar = typeof productivityBarColor !== 'undefined' ? productivityBarColor : null;
        if (hasMB) {
          const mb = typeof monthlyBudget !== 'undefined' ? monthlyBudget : 40000;
          db.query('INSERT INTO settings (user_id, backgroundColor, productivityBarColor, monthlyBudget) VALUES (?, ?, ?, ?)', [req.user.id, bg, bar, mb], (err2) => {
            if (err2) {
              console.error('РћС€РёР±РєР° РїСЂРё СЃРѕР·РґР°РЅРёРё РЅР°СЃС‚СЂРѕРµРє:', err2.sqlMessage || err2.message);
              return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
            }
            res.json({ message: 'РќР°СЃС‚СЂРѕР№РєРё РѕР±РЅРѕРІР»РµРЅС‹' });
          });
        } else {
          db.query('INSERT INTO settings (user_id, backgroundColor, productivityBarColor) VALUES (?, ?, ?)', [req.user.id, bg, bar], (err2) => {
            if (err2) {
              console.error('РћС€РёР±РєР° РїСЂРё СЃРѕР·РґР°РЅРёРё РЅР°СЃС‚СЂРѕРµРє:', err2.sqlMessage || err2.message);
              return res.status(500).send('РћС€РёР±РєР° СЃРµСЂРІРµСЂР°');
            }
            res.json({ message: 'РќР°СЃС‚СЂРѕР№РєРё РѕР±РЅРѕРІР»РµРЅС‹' });
          });
        }
      }
    });
  });
});

// --- Р¤РёРЅР°РЅСЃС‹: РєР°С‚РµРіРѕСЂРёРё ---
// РџРѕР»СѓС‡РёС‚СЊ РІСЃРµ РєР°С‚РµРіРѕСЂРёРё С„РёРЅР°РЅСЃРѕРІ РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ
app.get('/finance/categories', authenticateToken, (req, res) => {
  const sql = 'SELECT id, name, color, type FROM finance_categories WHERE user_id = ? ORDER BY type, name';
  db.query(sql, [req.user.id], (err, results) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РїРѕР»СѓС‡РµРЅРёРё РєР°С‚РµРіРѕСЂРёР№:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    res.json(results);
  });
});

// Р”РѕР±Р°РІРёС‚СЊ РєР°С‚РµРіРѕСЂРёСЋ С„РёРЅР°РЅСЃРѕРІ
app.post('/finance/categories', authenticateToken, (req, res) => {
  const { name, color, type } = req.body;
  if (!name || !type) {
    return res.status(400).json({ message: 'РќР°Р·РІР°РЅРёРµ Рё С‚РёРї РѕР±СЏР·Р°С‚РµР»СЊРЅС‹' });
  }
  const sql = 'INSERT INTO finance_categories (user_id, name, color, type) VALUES (?, ?, ?, ?)';
  db.query(sql, [req.user.id, name, color || '#d9c7f2', type], (err, result) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    res.json({ id: result.insertId, name, color: color || '#d9c7f2', type });
  });
});

// РћР±РЅРѕРІРёС‚СЊ РєР°С‚РµРіРѕСЂРёСЋ С„РёРЅР°РЅСЃРѕРІ
app.put('/finance/categories/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { name, color, type } = req.body;
  const sql = 'UPDATE finance_categories SET name = ?, color = ?, type = ? WHERE id = ? AND user_id = ?';
  db.query(sql, [name, color, type, id, req.user.id], (err, result) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'РљР°С‚РµРіРѕСЂРёСЏ РЅРµ РЅР°Р№РґРµРЅР°' });
    }
    res.json({ message: 'РљР°С‚РµРіРѕСЂРёСЏ РѕР±РЅРѕРІР»РµРЅР°' });
  });
});

// РЈРґР°Р»РёС‚СЊ РєР°С‚РµРіРѕСЂРёСЋ С„РёРЅР°РЅСЃРѕРІ
app.delete('/finance/categories/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const sql = 'DELETE FROM finance_categories WHERE id = ? AND user_id = ?';
  db.query(sql, [id, req.user.id], (err, result) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё РєР°С‚РµРіРѕСЂРёРё:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'РљР°С‚РµРіРѕСЂРёСЏ РЅРµ РЅР°Р№РґРµРЅР°' });
    }
    res.json({ message: 'РљР°С‚РµРіРѕСЂРёСЏ СѓРґР°Р»РµРЅР°' });
  });
});

// --- Р¤РёРЅР°РЅСЃС‹: С†РµР»Рё ---
// РџРѕР»СѓС‡РёС‚СЊ РІСЃРµ С„РёРЅР°РЅСЃРѕРІС‹Рµ С†РµР»Рё РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ
app.get('/finance/goals', authenticateToken, (req, res) => {
  const sql = 'SELECT g.id, g.name, g.amount, g.type, g.category_id, g.completed, c.name as category FROM finance_goals g LEFT JOIN finance_categories c ON g.category_id = c.id WHERE g.user_id = ? ORDER BY g.created_at DESC';
  db.query(sql, [req.user.id], (err, results) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РїРѕР»СѓС‡РµРЅРёРё С†РµР»РµР№:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    res.json(results || []);
  });
});

// РЎРѕР·РґР°С‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ С†РµР»СЊ
app.post('/finance/goals', authenticateToken, (req, res) => {
  const { name, amount, type, category } = req.body;
  if (!name || !amount || !type) {
    return res.status(400).json({ message: 'РќР°Р·РІР°РЅРёРµ, СЃСѓРјРјР° Рё С‚РёРї РѕР±СЏР·Р°С‚РµР»СЊРЅС‹' });
  }
  
  // РќР°Р№С‚Рё category_id РїРѕ РЅР°Р·РІР°РЅРёСЋ
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [req.user.id, category || 'Р”СЂСѓРіРѕРµ', type], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    
    const sql = 'INSERT INTO finance_goals (user_id, name, amount, type, category_id) VALUES (?, ?, ?, ?, ?)';
    db.query(sql, [req.user.id, name, Math.abs(amount), type, categoryId], (err, result) => {
      if (err) {
        console.error('РћС€РёР±РєР° РїСЂРё СЃРѕР·РґР°РЅРёРё С†РµР»Рё:', err.message);
        return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
      }
      res.json({ 
        id: result.insertId, 
        name, 
        amount: Math.abs(amount), 
        type, 
        category_id: categoryId,
        category: category || 'Р”СЂСѓРіРѕРµ',
        completed: false
      });
    });
  });
});

// РћР±РЅРѕРІРёС‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ С†РµР»СЊ
app.put('/finance/goals/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { name, amount, type, category, completed } = req.body;
  
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [req.user.id, category || 'Р”СЂСѓРіРѕРµ', type], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    
    const sql = 'UPDATE finance_goals SET name = ?, amount = ?, type = ?, category_id = ?, completed = ? WHERE id = ? AND user_id = ?';
    db.query(sql, [name, Math.abs(amount), type, categoryId, completed ? 1 : 0, id, req.user.id], (err, result) => {
      if (err) {
        console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё С†РµР»Рё:', err.message);
        return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Р¦РµР»СЊ РЅРµ РЅР°Р№РґРµРЅР°' });
      }
      res.json({ message: 'Р¦РµР»СЊ РѕР±РЅРѕРІР»РµРЅР°' });
    });
  });
});

// РЈРґР°Р»РёС‚СЊ С„РёРЅР°РЅСЃРѕРІСѓСЋ С†РµР»СЊ
app.delete('/finance/goals/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  // РћС‚РІСЏР·Р°С‚СЊ РІСЃРµ Р·Р°РґР°С‡Рё РѕС‚ СЌС‚РѕР№ С†РµР»Рё
  db.query('UPDATE tasks SET finance_goal_id = NULL WHERE finance_goal_id = ? AND user_id = ?', [id, req.user.id], (err) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РѕС‚РІСЏР·РєРµ Р·Р°РґР°С‡:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    
    const sql = 'DELETE FROM finance_goals WHERE id = ? AND user_id = ?';
    db.query(sql, [id, req.user.id], (err, result) => {
      if (err) {
        console.error('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё С†РµР»Рё:', err.message);
        return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Р¦РµР»СЊ РЅРµ РЅР°Р№РґРµРЅР°' });
      }
      res.json({ message: 'Р¦РµР»СЊ СѓРґР°Р»РµРЅР°' });
    });
  });
});

// РџРѕР»СѓС‡РёС‚СЊ Р·Р°РґР°С‡Рё РґР»СЏ С„РёРЅР°РЅСЃРѕРІРѕР№ С†РµР»Рё
app.get('/finance/goals/:id/tasks', authenticateToken, (req, res) => {
  const { id } = req.params;
  const sql = 'SELECT id, title, completed FROM tasks WHERE finance_goal_id = ? AND user_id = ?';
  db.query(sql, [id, req.user.id], (err, results) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РїРѕР»СѓС‡РµРЅРёРё Р·Р°РґР°С‡:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    const allCompleted = results.length > 0 && results.every(t => t.completed);
    res.json({ tasks: results || [], allCompleted });
  });
});

// --- Р¤РёРЅР°РЅСЃС‹: РѕРїРµСЂР°С†РёРё ---
// РџРѕР»СѓС‡РёС‚СЊ РІСЃРµ РѕРїРµСЂР°С†РёРё РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ
app.get('/finance/operations', authenticateToken, (req, res) => {
  // Include project info if linked
  const sql = `SELECT fo.id, fo.category_id, fo.amount, fo.type, fo.date, fo.comment,
                      fo.project_id, p.name AS project_name
               FROM finance_operations fo
               LEFT JOIN projects p ON p.id = fo.project_id
               WHERE fo.user_id = ?
               ORDER BY fo.date DESC`;
  db.query(sql, [req.user.id], (err, results) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё РїРѕР»СѓС‡РµРЅРёРё РѕРїРµСЂР°С†РёР№:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    // РћР±РѕРіР°С‰Р°РµРј РѕРїРµСЂР°С†РёРё РЅР°Р·РІР°РЅРёСЏРјРё РєР°С‚РµРіРѕСЂРёР№
    const categories = {};
    const sql2 = 'SELECT id, name FROM finance_categories WHERE user_id = ?';
    db.query(sql2, [req.user.id], (err2, cats) => {
      if (err2) {
        return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
      }
      cats.forEach(c => { categories[c.id] = c.name; });
      const enriched = results.map(op => ({
        ...op,
        category: categories[op.category_id] || 'Р”СЂСѓРіРѕРµ',
        projectId: op.project_id || null,
        projectName: op.project_name || null
      }));
      res.json(enriched);
    });
  });
});

// Р”РѕР±Р°РІРёС‚СЊ РѕРїРµСЂР°С†РёСЋ
app.post('/finance/operations', authenticateToken, (req, res) => {
  const { amount, type, date, comment, category, projectId } = req.body;
  if (!amount || !type || !date) {
    return res.status(400).json({ message: 'РЎСѓРјРјР°, С‚РёРї Рё РґР°С‚Р° РѕР±СЏР·Р°С‚РµР»СЊРЅС‹' });
  }
  
  // РќР°Р№С‚Рё category_id РїРѕ РЅР°Р·РІР°РЅРёСЋ
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [req.user.id, category || 'Р”СЂСѓРіРѕРµ', type], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    
    // include project_id column so that operations can optionally be linked to a project
    const sql = 'INSERT INTO finance_operations (user_id, category_id, amount, type, date, comment, project_id) VALUES (?, ?, ?, ?, ?, ?, ?)';
    db.query(sql, [req.user.id, categoryId, Math.abs(amount), type, date, comment || '', projectId || null], (err, result) => {
      if (err) {
        console.error('РћС€РёР±РєР° РїСЂРё РґРѕР±Р°РІР»РµРЅРёРё РѕРїРµСЂР°С†РёРё:', err.message);
        return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
      }
      // return project info if provided
      res.json({ 
        id: result.insertId, 
        amount: type === 'expense' ? -Math.abs(amount) : Math.abs(amount),
        type, 
        date, 
        comment: comment || '',
        category: category || 'Р”СЂСѓРіРѕРµ',
        projectId: projectId || null,
        projectName: null // will be filled when fetched globally
      });
    });
  });
});

// РћР±РЅРѕРІРёС‚СЊ РѕРїРµСЂР°С†РёСЋ
app.put('/finance/operations/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { amount, type, date, comment, category, projectId } = req.body;
  
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [req.user.id, category || 'Р”СЂСѓРіРѕРµ', type], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    
    // include project_id in update so that linking can be changed
    const sql = 'UPDATE finance_operations SET category_id = ?, amount = ?, type = ?, date = ?, comment = ?, project_id = ? WHERE id = ? AND user_id = ?';
    db.query(sql, [categoryId, Math.abs(amount), type, date, comment || '', projectId || null, id, req.user.id], (err, result) => {
      if (err) {
        console.error('РћС€РёР±РєР° РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё РѕРїРµСЂР°С†РёРё:', err.message);
        return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'РћРїРµСЂР°С†РёСЏ РЅРµ РЅР°Р№РґРµРЅР°' });
      }
      // Р’РµСЂРЅС‘Рј РєР»РёРµРЅС‚Сѓ РѕР±РЅРѕРІР»С‘РЅРЅСѓСЋ РѕРїРµСЂР°С†РёСЋ СЃ РёРјРµРЅРµРј РєР°С‚РµРіРѕСЂРёРё Рё Р·РЅР°РєРѕРј СЃСѓРјРјС‹
      const selectSql = `SELECT fo.id, fo.amount, fo.type, fo.date, fo.comment, fc.name as category,
                                 fo.project_id, p.name AS project_name
                         FROM finance_operations fo
                         LEFT JOIN finance_categories fc ON fc.id = fo.category_id
                         LEFT JOIN projects p ON p.id = fo.project_id
                         WHERE fo.id = ? AND fo.user_id = ?`;
      db.query(selectSql, [id, req.user.id], (err2, rows) => {
        if (err2) {
          console.error('РћС€РёР±РєР° РїСЂРё РІС‹Р±РѕСЂРєРµ РѕР±РЅРѕРІР»С‘РЅРЅРѕР№ РѕРїРµСЂР°С†РёРё:', err2.message);
          return res.json({ message: 'РћРїРµСЂР°С†РёСЏ РѕР±РЅРѕРІР»РµРЅР°' });
        }
        if (!rows || rows.length === 0) return res.status(404).json({ message: 'РћРїРµСЂР°С†РёСЏ РЅРµ РЅР°Р№РґРµРЅР° РїРѕСЃР»Рµ РѕР±РЅРѕРІР»РµРЅРёСЏ' });
        const op = rows[0];
        // РІРµСЂРЅСѓС‚СЊ amount СЃРѕ Р·РЅР°РєРѕРј РІ СЃРѕРѕС‚РІРµС‚СЃС‚РІРёРё СЃ С‚РёРїРѕРј
        op.amount = op.type === 'expense' ? -Math.abs(op.amount) : Math.abs(op.amount);
        op.category = op.category || 'Р”СЂСѓРіРѕРµ';
        op.projectId = op.project_id || null;
        op.projectName = op.project_name || null;
        res.json(op);
      });
    });
  });
});

// РЈРґР°Р»РёС‚СЊ РѕРїРµСЂР°С†РёСЋ
app.delete('/finance/operations/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const sql = 'DELETE FROM finance_operations WHERE id = ? AND user_id = ?';
  db.query(sql, [id, req.user.id], (err, result) => {
    if (err) {
      console.error('РћС€РёР±РєР° РїСЂРё СѓРґР°Р»РµРЅРёРё РѕРїРµСЂР°С†РёРё:', err.message);
      return res.status(500).json({ message: 'РћС€РёР±РєР° СЃРµСЂРІРµСЂР°' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'РћРїРµСЂР°С†РёСЏ РЅРµ РЅР°Р№РґРµРЅР°' });
    }
    res.json({ message: 'РћРїРµСЂР°С†РёСЏ СѓРґР°Р»РµРЅР°' });
  });
});

// Р—Р°РїСѓСЃРє СЃРµСЂРІРµСЂР° РЅР° РїРѕСЂС‚Сѓ 3001
const PORT = 3001;
setupSwagger(app, PORT);
app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});


