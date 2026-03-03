const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors({
  origin: true, // отражать запрашиваемый Origin
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  credentials: true
}));
app.use(express.json());

// Настройка подключения к базе данных MySQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'zie8Ri3u', 
  database: 'task_planner',
  dateStrings: true,
});

// Проверка подключения к базе данных
db.connect((err) => {
  if (err) {
    console.error('Ошибка подключения к MySQL:', err.message);
    process.exit(1); 
  }
  console.log('Подключено к MySQL');
});

// --- Аутентификация ---
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
const NEURO_API_BASE_URL = process.env.NEURO_API_BASE_URL || '';
const NEURO_CHAT_PATH = process.env.NEURO_CHAT_PATH || '/chat/completions';
const NEURO_MODEL = process.env.NEURO_MODEL || 'gpt-4o-mini';
const NEURO_REQUEST_FORMAT = process.env.NEURO_REQUEST_FORMAT || 'openai';

function generateToken(user) {
  return jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Токен не предоставлен' });
  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) return res.status(401).json({ message: 'Недействительный токен' });
    req.user = { id: payload.id, username: payload.username };
    next();
  });}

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
      return res.status(400).json({ message: 'Укажите username и password' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: 'Пароль должен быть не менее 8 символов' });
    }
    // Проверим, что пользователя с таким username нет
    db.query('SELECT id FROM users WHERE username = ?', [username], async (err, rows) => {
      if (err) return res.status(500).json({ message: 'Ошибка сервера' });
      if (rows.length > 0) return res.status(409).json({ message: 'Пользователь с таким логином уже зарегистрирован' });

      const hash = await bcrypt.hash(password, 10);
      db.query('INSERT INTO users (username, password) VALUES (?, ?)', [username, hash], (err, result) => {
        if (err) return res.status(500).json({ message: 'Ошибка сервера' });
        const user = { id: result.insertId, username };
        const token = generateToken(user);
        res.status(201).json({ user, token });
      });
    });
  } catch (e) {
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Вход
app.post('/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Укажите username и password' });
  }
  db.query('SELECT id, username, password FROM users WHERE username = ?', [username], async (err, rows) => {
    if (err) return res.status(500).json({ message: 'Ошибка сервера' });
    if (rows.length === 0) return res.status(401).json({ message: 'Неверные данные' });
    const userRow = rows[0];
    const ok = await bcrypt.compare(password, userRow.password);
    if (!ok) return res.status(401).json({ message: 'Неверные данные' });
    const user = { id: userRow.id, username: userRow.username };
    const token = generateToken(user);
    res.json({ user, token });
  });
});

// Текущий пользователь
app.get('/auth/me', authenticateToken, (req, res) => {
  res.json({ id: req.user.id, username: req.user.username });
});

// Обновление профиля пользователя (username, password)
app.put('/auth/me', authenticateToken, async (req, res) => {
  try {
    const { username, password } = req.body;
    const userId = req.user.id;

    if (!username && !password) return res.status(400).json({ message: 'Нечего обновлять' });

    // Если смена username — проверим уникальность
    if (username) {
      db.query('SELECT id FROM users WHERE username = ? AND id != ?', [username, userId], async (err, rows) => {
        if (err) return res.status(500).json({ message: 'Ошибка сервера' });
        if (rows.length > 0) return res.status(409).json({ message: 'Логин уже занят' });
        // Обновим username (и пароль ниже, если есть)
        const finishUpdate = async () => {
          if (password) {
            if (String(password).length < 8) return res.status(400).json({ message: 'Пароль должен быть не менее 8 символов' });
            const hash = await bcrypt.hash(password, 10);
            db.query('UPDATE users SET username = ?, password = ? WHERE id = ?', [username, hash, userId], (err2) => {
              if (err2) return res.status(500).json({ message: 'Ошибка сервера' });
              return res.json({ message: 'Профиль обновлён', username });
            });
          } else {
            db.query('UPDATE users SET username = ? WHERE id = ?', [username, userId], (err2) => {
              if (err2) return res.status(500).json({ message: 'Ошибка сервера' });
              return res.json({ message: 'Профиль обновлён', username });
            });
          }
        };
        finishUpdate();
      });
      return;
    }

    // Только пароль
    if (password) {
      if (String(password).length < 8) return res.status(400).json({ message: 'Пароль должен быть не менее 8 символов' });
      const hash = await bcrypt.hash(password, 10);
      db.query('UPDATE users SET password = ? WHERE id = ?', [hash, userId], (err) => {
        if (err) return res.status(500).json({ message: 'Ошибка сервера' });
        return res.json({ message: 'Пароль обновлён' });
      });
      return;
    }
  } catch (e) {
    console.error('Ошибка при обновлении профиля:', e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Генерация ссылки для подключения Telegram: возвращает ссылку с токеном пользователя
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
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// --- Вспомогательные функции для финансовых операций ---
// Создать финансовую операцию для задачи
function createFinanceOperation(userId, financeType, financeAmount, financeCategory, dueDate, taskTitle, callback) {
  if (!financeType || !financeAmount || financeAmount <= 0) {
    return callback(null); // нет финанса для этой задачи
  }

  // Найти или создать категорию
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [userId, financeCategory || 'Другое', financeType], (err, catResults) => {
    let categoryId = null;
    if (catResults && catResults.length > 0) {
      categoryId = catResults[0].id;
    }
    
    const insertOperationSql = 'INSERT INTO finance_operations (user_id, category_id, amount, type, date, comment) VALUES (?, ?, ?, ?, ?, ?)';
    const comment = `Задача: ${taskTitle}`;
    const operationDate = dueDate || new Date().toISOString().split('T')[0];
    
    db.query(insertOperationSql, [userId, categoryId, financeAmount, financeType, operationDate, comment], (err, result) => {
      if (err) {
        console.error('Ошибка при создании финансовой операции:', err.message);
        return callback(null);
      }
      callback(result.insertId);
    });
  });
}

// Обновить финансовую операцию
function updateFinanceOperation(userId, operationId, financeAmount, financeCategory, financeType, callback) {
  if (!operationId) return callback();
  
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [userId, financeCategory || 'Другое', financeType], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    
    const updateSql = 'UPDATE finance_operations SET amount = ?, category_id = ?, type = ? WHERE id = ? AND user_id = ?';
    db.query(updateSql, [financeAmount, categoryId, financeType, operationId, userId], (err, result) => {
      if (err) {
        console.error('Ошибка при обновлении финансовой операции:', err.message);
      }
      callback();
    });
  });
}

// Удалить финансовую операцию
function deleteFinanceOperation(userId, operationId, callback) {
  if (!operationId) return callback();
  
  const deleteSql = 'DELETE FROM finance_operations WHERE id = ? AND user_id = ?';
  db.query(deleteSql, [operationId, userId], (err) => {
    if (err) {
      console.error('Ошибка при удалении финансовой операции:', err.message);
    }
    callback();
  });
}

app.get('/tasks', authenticateToken, (req, res) => {
  const query = 'SELECT * FROM tasks WHERE user_id = ?';
  db.query(query, [req.user.id], (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');

    console.log("Сырые данные из БД:", results);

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

    console.log("Отправляем клиенту:", formattedResults);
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
      console.error('Ошибка при добавлении задачи:', err);
      return res.status(500).send('Ошибка сервера');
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
    console.error('Некорректный id задачи:', req.params.id);
    return res.status(400).json({ message: 'Некорректный id задачи' });
  }
  console.log('DELETE /tasks/:id', id);
  
  // Сначала получить задачу для удаления финансовой операции
  const getTaskSql = 'SELECT finance_operation_id FROM tasks WHERE id = ? AND user_id = ?';
  db.query(getTaskSql, [id, req.user.id], (err, results) => {
    if (err || !results.length) {
      console.error('Ошибка при получении задачи:', err);
      return res.status(404).json({ message: 'Задача не найдена' });
    }
    
    const financeOperationId = results[0].finance_operation_id;
    
    // Удалить саму задачу
    const query = 'DELETE FROM tasks WHERE id = ? AND user_id = ?';
    db.query(query, [id, req.user.id], (err, result) => {
      if (err) {
        console.error('Ошибка при удалении задачи:', err);
        return res.status(500).json({ message: 'Ошибка сервера' });
      }
      if (result.affectedRows === 0) {
        console.warn('Задача не найдена для удаления. id:', id);
        return res.status(404).json({ message: 'Задача не найдена' });
      }
      
      // Удалить связанную финансовую операцию
      if (financeOperationId) {
        deleteFinanceOperation(req.user.id, financeOperationId, () => {
          res.json({ message: 'Задача и её финансовая операция успешно удалены' });
        });
      } else {
        res.json({ message: 'Задача успешно удалена' });
      }
    });
  });
});

app.put('/tasks/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  let { title, dueDate, startTime, endTime, category, completed, financeType, financeAmount, financeCategory } = req.body;

  // Гарантируем, что обязательные поля не null и не undefined
  if (!title) title = '';
  if (!dueDate) dueDate = '1970-01-01';
  if (typeof startTime === 'undefined') startTime = null;
  if (typeof endTime === 'undefined') endTime = null;
  if (typeof category === 'undefined') category = null;
  if (typeof completed === 'undefined' || completed === null) completed = 0;

  console.log(`Обновление задачи с ID ${id}:`, { title, dueDate, startTime, endTime, category, completed, financeType, financeAmount, financeCategory });

  // Сначала получить текущую задачу
  const getTaskSql = 'SELECT * FROM tasks WHERE id = ? AND user_id = ?';
  db.query(getTaskSql, [id, req.user.id], (err, results) => {
    if (err || !results.length) {
      console.error('Ошибка при получении задачи:', err);
      return res.status(404).json({ message: 'Задача не найдена' });
    }

    const oldTask = results[0];
    const wasCompleted = oldTask.completed;
    const nowCompleted = !!completed;
    const hasFinanceInfo = financeType && financeAmount && financeAmount > 0;

    let financeOperationId = oldTask.finance_operation_id;

    // Обновить саму задачу
    const updateQuery = 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ?, notified = 0, finance_type = ?, finance_amount = ?, finance_category = ?, finance_operation_id = ? WHERE id = ? AND user_id = ?';

    const dbFinanceType = financeType && String(financeType).trim() !== '' ? financeType : null;
    const dbFinanceAmount = financeAmount && !isNaN(financeAmount) && financeAmount > 0 ? parseFloat(financeAmount) : null;
    const dbFinanceCategory = financeCategory && String(financeCategory).trim() !== '' ? financeCategory : null;

    if (!wasCompleted && nowCompleted && hasFinanceInfo) {
      // Задача завершена впервые - создать финансовую операцию
      createFinanceOperation(req.user.id, dbFinanceType, dbFinanceAmount, dbFinanceCategory, dueDate, title, (newOpId) => {
        financeOperationId = newOpId || null;
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
          if (err) {
            console.error('Ошибка при обновлении задачи:', err);
            return res.status(500).json({ message: 'Ошибка сервера', error: err.sqlMessage });
          }
          console.log(`Задача с ID ${id} успешно обновлена с финансовой операцией ${financeOperationId}`);
          res.json({ 
            message: 'Задача успешно обновлена',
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
      // Задача остаётся выполненной - обновить финансовую операцию
      updateFinanceOperation(req.user.id, financeOperationId, dbFinanceAmount, dbFinanceCategory, dbFinanceType, () => {
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
          if (err) {
            console.error('Ошибка при обновлении задачи:', err);
            return res.status(500).json({ message: 'Ошибка сервера', error: err.sqlMessage });
          }
          console.log(`Задача с ID ${id} успешно обновлена`);
          res.json({ 
            message: 'Задача успешно обновлена',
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
      // Задача отмечена как не выполненная - удалить финансовую операцию
      deleteFinanceOperation(req.user.id, financeOperationId, () => {
        financeOperationId = null;
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, null, id, req.user.id], (err) => {
          if (err) {
            console.error('Ошибка при обновлении задачи:', err);
            return res.status(500).json({ message: 'Ошибка сервера', error: err.sqlMessage });
          }
          console.log(`Задача с ID ${id} отмечена как не выполненная и финансовая операция удалена`);
          res.json({ 
            message: 'Задача успешно обновлена',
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
      // Стандартное обновление без изменения финансовой операции
      db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
        if (err) {
          console.error('Ошибка при обновлении задачи:', err);
          return res.status(500).json({ message: 'Ошибка сервера', error: err.sqlMessage });
        }
        console.log(`Задача с ID ${id} успешно обновлена`);
        res.json({ 
          message: 'Задача успешно обновлена',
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

  // Гарантируем, что обязательные поля не null и не undefined
  if (!title) title = '';
  if (!dueDate) dueDate = '1970-01-01';
  if (typeof startTime === 'undefined') startTime = null;
  if (typeof endTime === 'undefined') endTime = null;
  if (typeof category === 'undefined') category = null;
  if (typeof completed === 'undefined' || completed === null) completed = 0;

  console.log(`PATCH задачи с ID ${id}:`, { title, dueDate, startTime, endTime, category, completed, financeType, financeAmount, financeCategory });

  // Сначала получить текущую задачу
  const getTaskSql = 'SELECT * FROM tasks WHERE id = ? AND user_id = ?';
  db.query(getTaskSql, [id, req.user.id], (err, results) => {
    if (err || !results.length) {
      console.error('Ошибка при получении задачи:', err);
      return res.status(404).json({ message: 'Задача не найдена' });
    }

    const oldTask = results[0];
    const wasCompleted = oldTask.completed;
    const nowCompleted = !!completed;
    const hasFinanceInfo = financeType && financeAmount && financeAmount > 0;

    let financeOperationId = oldTask.finance_operation_id;

    // Обновить саму задачу
    const updateQuery = 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ?, finance_type = ?, finance_amount = ?, finance_category = ?, finance_operation_id = ? WHERE id = ? AND user_id = ?';

    const dbFinanceType = financeType && String(financeType).trim() !== '' ? financeType : null;
    const dbFinanceAmount = financeAmount && !isNaN(financeAmount) && financeAmount > 0 ? parseFloat(financeAmount) : null;
    const dbFinanceCategory = financeCategory && String(financeCategory).trim() !== '' ? financeCategory : null;

    // Логика для финансовых операций:
    // 1. Если задача была не выполнена, а теперь выполнена - создать операцию
    // 2. Если задача была выполнена и остаётся выполненной - обновить операцию
    // 3. Если задача была выполнена, а теперь не выполнена - удалить операцию
    // 4. Если нет финансовой информации - удалить операцию (если была)

    if (!wasCompleted && nowCompleted && hasFinanceInfo) {
      // Задача завершена впервые - создать финансовую операцию
      createFinanceOperation(req.user.id, dbFinanceType, dbFinanceAmount, dbFinanceCategory, dueDate, title, (newOpId) => {
        financeOperationId = newOpId || null;
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
          if (err) {
            console.error('Ошибка при обновлении задачи:', err);
            return res.status(500).json({ message: 'Ошибка сервера', error: err.sqlMessage });
          }
          console.log(`Задача с ID ${id} успешно обновлена с финансовой операцией ${financeOperationId}`);
          res.json({
            message: 'Задача успешно обновлена',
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
      // Задача остаётся выполненной - обновить финансовую операцию
      updateFinanceOperation(req.user.id, financeOperationId, dbFinanceAmount, dbFinanceCategory, dbFinanceType, () => {
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
          if (err) {
            console.error('Ошибка при обновлении задачи:', err);
            return res.status(500).json({ message: 'Ошибка сервера', error: err.sqlMessage });
          }
          console.log(`Задача с ID ${id} успешно обновлена`);
          res.json({
            message: 'Задача успешно обновлена',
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
      // Задача отмечена как не выполненная - удалить финансовую операцию
      deleteFinanceOperation(req.user.id, financeOperationId, () => {
        financeOperationId = null;
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, null, id, req.user.id], (err) => {
          if (err) {
            console.error('Ошибка при обновлении задачи:', err);
            return res.status(500).json({ message: 'Ошибка сервера', error: err.sqlMessage });
          }
          console.log(`Задача с ID ${id} отмечена как не выполненная и финансовая операция удалена`);
          res.json({
            message: 'Задача успешно обновлена',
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
      // Стандартное обновление без изменения финансовой операции
      db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err) => {
        if (err) {
          console.error('Ошибка при обновлении задачи:', err);
          return res.status(500).json({ message: 'Ошибка сервера', error: err.sqlMessage });
        }
        console.log(`Задача с ID ${id} успешно обновлена`);
        res.json({
          message: 'Задача успешно обновлена',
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


// --- Проекты ---

// Получить список проектов с агрегированными статистиками
app.get('/projects', authenticateToken, (req, res) => {
  const sql = `
    SELECT
      p.id, p.name, p.description, p.status,
      (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.user_id = ?) as taskCount,
      -- число завершённых задач влияет на прогресс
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
      console.error('Ошибка при получении проектов:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    const projects = (results || []).map(r => ({
      ...r,
      totalIncome: r.totalIncome || 0,
      totalExpense: r.totalExpense || 0,
      profit: (r.totalIncome || 0) - (r.totalExpense || 0),
      // чтобы клиент не ломался
      totalTasks: r.taskCount || 0,
      completedTasks: r.completedCount || 0
    }));
    res.json(projects);
  });
});

// Создать новый проект
app.post('/projects', authenticateToken, (req, res) => {
  const { name, description } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Название проекта обязательно' });
  }
  const userId = req.user.id;
  const sql = 'INSERT INTO projects (user_id, name, description, status) VALUES (?, ?, ?, ?)';
  db.query(sql, [userId, name, description || '', 'active'], (err, result) => {
    if (err) {
      console.error('Ошибка при создании проекта:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    res.status(201).json({ id: result.insertId, user_id: userId, name, description: description || '', status: 'active', taskCount:0, noteCount:0, totalIncome:0, totalExpense:0, profit:0 });
  });
});

// Обновить проект
app.put('/projects/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { name, description, status } = req.body;
  const updates = [];
  const params = [];
  if (typeof name !== 'undefined') { updates.push('name = ?'); params.push(name); }
  if (typeof description !== 'undefined') { updates.push('description = ?'); params.push(description); }
  if (typeof status !== 'undefined') { updates.push('status = ?'); params.push(status); }
  if (updates.length === 0) return res.status(400).json({ message: 'Нечего обновлять' });
  const sql = `UPDATE projects SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`;
  params.push(id, req.user.id);
  db.query(sql, params, (err, result) => {
    if (err) {
      console.error('Ошибка при обновлении проекта:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Проект не найден' });
    res.json({ message: 'Проект обновлён' });
  });
});

// Удалить проект и отвязать связанные сущности
app.delete('/projects/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  // отвязать задачи, заметки, финансы
  db.query('UPDATE tasks SET project_id = NULL WHERE project_id = ? AND user_id = ?', [id, userId], (err) => {
    if (err) console.error('Ошибка при отвязке задач:', err.message);
    db.query('UPDATE notes SET project_id = NULL WHERE project_id = ? AND user_id = ?', [id, userId], (err2) => {
      if (err2) console.error('Ошибка при отвязке заметок:', err2.message);
      db.query('UPDATE finance_operations SET project_id = NULL WHERE project_id = ? AND user_id = ?', [id, userId], (err3) => {
        if (err3) console.error('Ошибка при отвязке финансов:', err3.message);
        db.query('DELETE FROM projects WHERE id = ? AND user_id = ?', [id, userId], (err4, result) => {
          if (err4) {
            console.error('Ошибка при удалении проекта:', err4.message);
            return res.status(500).json({ message: 'Ошибка сервера' });
          }
          if (result.affectedRows === 0) return res.status(404).json({ message: 'Проект не найден' });
          return res.json({ message: 'Проект удалён' });
        });
      });
    });
  });
});

// Детали проекта (задачи, заметки, финансы)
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
    if (err) return res.status(500).json({ message: 'Ошибка сервера' });
    details.tasks = tasks || [];
    db.query(notesSql, [id, userId], (err2, notes) => {
      if (err2) return res.status(500).json({ message: 'Ошибка сервера' });
      details.notes = notes || [];
      db.query(financeSql, [id, userId], (err3, finances) => {
        if (err3) return res.status(500).json({ message: 'Ошибка сервера' });
        details.finances = finances || [];
        res.json(details);
      });
    });
  });
});

// Добавление задачи в проект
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
      console.error('Ошибка при добавлении задачи в проект:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    res.status(201).json({ id: result.insertId, title, dueDate, startTime: dbStart, endTime: dbEnd, category: dbCategory, completed: false, projectId });
  });
});

// Добавление финансовой операции в проект
app.post('/projects/:id/finance', authenticateToken, (req, res) => {
  const projectId = req.params.id;
  const { type, amount, date, comment, category } = req.body;
  const userId = req.user.id;
  if (!amount || !type || !date) {
    return res.status(400).json({ message: 'Сумма, тип и дата обязательны' });
  }
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [userId, category || 'Другое', type], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    const sql = 'INSERT INTO finance_operations (user_id, category_id, amount, type, date, comment, project_id) VALUES (?, ?, ?, ?, ?, ?, ?)';
    db.query(sql, [userId, categoryId, Math.abs(amount), type, date, comment || '', projectId], (err2, result) => {
      if (err2) {
        console.error('Ошибка при добавлении операции в проект:', err2.message);
        return res.status(500).json({ message: 'Ошибка сервера' });
      }
      res.json({ id: result.insertId, amount: type === 'expense' ? -Math.abs(amount) : Math.abs(amount), type, date, comment: comment || '', category: category || 'Другое', projectId });
    });
  });
});

// Добавление заметки в проект
app.post('/projects/:id/notes', authenticateToken, (req, res) => {
  const projectId = req.params.id;
  const { title, text, category } = req.body;
  const userId = req.user.id;
  const dbCategory = category && String(category).trim() !== '' ? category : null;
  const dbTitle = title && String(title).trim() !== '' ? title : null;
  const sql = 'INSERT INTO notes (title, text, category, user_id, project_id) VALUES (?, ?, ?, ?, ?)';
  db.query(sql, [dbTitle, text, dbCategory, userId, projectId], (err, result) => {
    if (err) {
      console.error('Ошибка при добавлении заметки в проект:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    // Get project name
    db.query('SELECT name FROM projects WHERE id = ?', [projectId], (err2, projResults) => {
      const projectName = (projResults && projResults.length) ? projResults[0].name : null;
      res.status(201).json({ id: result.insertId, title: dbTitle, text, category: dbCategory, projectId, projectName });
    });
  });
});

// --- Категории задач ---
app.get('/categories', authenticateToken, (req, res) => {
  db.query('SELECT * FROM categories WHERE user_id = ?', [req.user.id], (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.json(results);
  });
});

app.post('/categories', authenticateToken, (req, res) => {
  const { name, color } = req.body;
  console.log('POST /categories:', { name, color, userId: req.user.id });
  
  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Название категории не может быть пустым' });
  }
  // Проверяем дублирование - загружаем все категории пользователя и проверяем в коде
  db.query('SELECT id, name FROM categories WHERE user_id = ?', [req.user.id], (err, results) => {
    if (err) {
      console.error('Ошибка при загрузке категорий:', err);
      return res.status(500).json({ message: 'Ошибка при проверке дублирования' });
    }
    
    // Проверяем дублирование case-insensitive
    const duplicate = results.find(cat => cat.name.toLowerCase() === name.toLowerCase());
    if (duplicate) {
      return res.status(409).json({ message: 'Категория с таким названием уже существует' });
    }
    
    db.query('INSERT INTO categories (name, color, user_id) VALUES (?, ?, ?)', [name, color, req.user.id], (err, result) => {
      if (err) {
        console.error('Ошибка при добавлении категории:', err);
        return res.status(500).json({ message: 'Ошибка при добавлении категории' });
      }
      console.log('Категория добавлена:', { id: result.insertId, name, color });
      res.status(201).json({ id: result.insertId, name, color });
    });
  });
});

app.delete('/categories/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  // Проверяем, что категория принадлежит пользователю
  db.query('SELECT name FROM categories WHERE id = ? AND user_id = ?', [id, req.user.id], (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    if (!results.length) return res.status(404).send('Категория не найдена');
    const catName = results[0].name;
    // Удаляем задачи этой категории только текущего пользователя
    db.query('DELETE FROM tasks WHERE category = ? AND user_id = ?', [catName, req.user.id], (err) => {
      if (err) return res.status(500).send('Ошибка при удалении задач этой категории');
      db.query('DELETE FROM categories WHERE id = ? AND user_id = ?', [id, req.user.id], (err) => {
        if (err) return res.status(500).send('Ошибка сервера');
        res.json({ message: 'Категория и все её задачи удалены' });
      });
    });
  });
})

// --- Категории заметок ---
app.get('/note-categories', authenticateToken, (req, res) => {
  db.query('SELECT * FROM note_categories WHERE user_id = ?', [req.user.id], (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.json(results);
  });
});

app.post('/note-categories', authenticateToken, (req, res) => {
  const { name, color } = req.body;
  console.log('POST /note-categories:', { name, color, userId: req.user.id });
  
  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Название категории не может быть пустым' });
  }
  // Проверяем дублирование - загружаем все категории пользователя и проверяем в коде
  db.query('SELECT id, name FROM note_categories WHERE user_id = ?', [req.user.id], (err, results) => {
    if (err) {
      console.error('Ошибка при загрузке категорий заметок:', err);
      return res.status(500).json({ message: 'Ошибка при проверке дублирования' });
    }
    
    // Проверяем дублирование case-insensitive
    const duplicate = results.find(cat => cat.name.toLowerCase() === name.toLowerCase());
    if (duplicate) {
      return res.status(409).json({ message: 'Категория с таким названием уже существует' });
    }
    
    db.query('INSERT INTO note_categories (name, color, user_id) VALUES (?, ?, ?)', [name, color, req.user.id], (err, result) => {
      if (err) {
        console.error('Ошибка при добавлении категории заметок:', err);
        return res.status(500).json({ message: 'Ошибка при добавлении категории' });
      }
      console.log('Категория заметок добавлена:', { id: result.insertId, name, color });
      res.status(201).json({ id: result.insertId, name, color });
    });
  });
});

app.delete('/note-categories/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  db.query('DELETE FROM note_categories WHERE id = ? AND user_id = ?', [id, req.user.id], (err, result) => {
    if (err) return res.status(500).send('Ошибка сервера');
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Категория заметок не найдена' });
    res.json({ message: 'Категория заметок удалена' });
  });
});

// --- Заметки ---
app.get('/notes', authenticateToken, (req, res) => {
  // include title column when returning notes, and project info if note is linked to a project
  db.query(`
    SELECT n.id, n.title, n.text, n.category, n.project_id, p.name as projectName
    FROM notes n
    LEFT JOIN projects p ON n.project_id = p.id AND p.user_id = ?
    WHERE n.user_id = ?
  `, [req.user.id, req.user.id], (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.json(results);
  });
});

app.post('/notes', authenticateToken, (req, res) => {
  const { title, text, category } = req.body;
  const dbCategory = category && String(category).trim() !== '' ? category : null;
  const dbTitle = title && String(title).trim() !== '' ? title : null;
  db.query('INSERT INTO notes (title, text, category, user_id) VALUES (?, ?, ?, ?)', [dbTitle, text, dbCategory, req.user.id], (err, result) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.status(201).json({ id: result.insertId, title: dbTitle, text, category: dbCategory });
  });
});

app.put('/notes/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { title, text, category } = req.body;
  db.query('UPDATE notes SET title = ?, text = ?, category = ? WHERE id = ? AND user_id = ?', [title, text, category, id, req.user.id], (err, result) => {
    if (err) return res.status(500).send('Ошибка сервера');
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Заметка не найдена' });
    res.json({ message: 'Заметка обновлена' });
  });
});

app.delete('/notes/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  db.query('DELETE FROM notes WHERE id = ? AND user_id = ?', [id, req.user.id], (err, result) => {
    if (err) return res.status(500).send('Ошибка сервера');
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Заметка не найдена' });
    res.json({ message: 'Заметка удалена' });
  });
});

// --- Настройки (цвет фона) ---
app.get('/settings', authenticateToken, (req, res) => {
  db.query('SELECT * FROM settings WHERE user_id = ? LIMIT 1', [req.user.id], (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    if (results && results.length > 0) {
      return res.json(results[0]);
    }
    // Если настроек нет — создаём дефолтные и возвращаем
    db.query("SHOW COLUMNS FROM settings LIKE 'monthlyBudget'", (errc, colRes) => {
      if (errc) {
        // не удалось проверить — вставим базовые колонки
        const defaultBg = '#ffffff';
        db.query(
          'INSERT INTO settings (user_id, backgroundColor, productivityBarColor) VALUES (?, ?, ?)',
          [req.user.id, defaultBg, null],
          (err2, result2) => {
            if (err2) return res.status(500).send('Ошибка сервера');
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
              if (err2) return res.status(500).send('Ошибка сервера');
              res.json({ id: result2.insertId, user_id: req.user.id, backgroundColor: defaultBg, productivityBarColor: null, monthlyBudget: defaultMonthly });
            }
          );
        } else {
          const defaultBg2 = '#ffffff';
          db.query(
            'INSERT INTO settings (user_id, backgroundColor, productivityBarColor) VALUES (?, ?, ?)',
            [req.user.id, defaultBg2, null],
            (err2, result2) => {
              if (err2) return res.status(500).send('Ошибка сервера');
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
  // Проверим, есть ли колонка monthlyBudget
  db.query("SHOW COLUMNS FROM settings LIKE 'monthlyBudget'", (errc, colRes) => {
    const hasMB = !errc && Array.isArray(colRes) && colRes.length > 0;
    // Получим текущие настройки, если есть
    db.query('SELECT * FROM settings WHERE user_id = ? LIMIT 1', [req.user.id], (err, results) => {
      if (err) {
        console.error('Ошибка при чтении настроек:', err.sqlMessage || err.message);
        return res.status(500).send('Ошибка сервера');
      }
      if (results && results.length > 0) {
        const cur = results[0];
        const newBg = typeof backgroundColor !== 'undefined' ? backgroundColor : (cur.backgroundColor || '#ffffff');
        const newBar = typeof productivityBarColor !== 'undefined' ? productivityBarColor : (cur.productivityBarColor || null);
        if (hasMB) {
          const newMB = typeof monthlyBudget !== 'undefined' ? monthlyBudget : (typeof cur.monthlyBudget !== 'undefined' && cur.monthlyBudget !== null ? cur.monthlyBudget : 40000);
          db.query('UPDATE settings SET backgroundColor = ?, productivityBarColor = ?, monthlyBudget = ? WHERE user_id = ?', [newBg, newBar, newMB, req.user.id], (err2) => {
            if (err2) {
              console.error('Ошибка при сохранении настроек:', err2.sqlMessage || err2.message);
              return res.status(500).send('Ошибка сервера');
            }
            res.json({ message: 'Настройки обновлены' });
          });
        } else {
          db.query('UPDATE settings SET backgroundColor = ?, productivityBarColor = ? WHERE user_id = ?', [newBg, newBar, req.user.id], (err2) => {
            if (err2) {
              console.error('Ошибка при сохранении настроек:', err2.sqlMessage || err2.message);
              return res.status(500).send('Ошибка сервера');
            }
            res.json({ message: 'Настройки обновлены' });
          });
        }
      } else {
        // Нет строки — вставим новую (учитывая наличие колонки monthlyBudget)
        const bg = typeof backgroundColor !== 'undefined' ? backgroundColor : '#ffffff';
        const bar = typeof productivityBarColor !== 'undefined' ? productivityBarColor : null;
        if (hasMB) {
          const mb = typeof monthlyBudget !== 'undefined' ? monthlyBudget : 40000;
          db.query('INSERT INTO settings (user_id, backgroundColor, productivityBarColor, monthlyBudget) VALUES (?, ?, ?, ?)', [req.user.id, bg, bar, mb], (err2) => {
            if (err2) {
              console.error('Ошибка при создании настроек:', err2.sqlMessage || err2.message);
              return res.status(500).send('Ошибка сервера');
            }
            res.json({ message: 'Настройки обновлены' });
          });
        } else {
          db.query('INSERT INTO settings (user_id, backgroundColor, productivityBarColor) VALUES (?, ?, ?)', [req.user.id, bg, bar], (err2) => {
            if (err2) {
              console.error('Ошибка при создании настроек:', err2.sqlMessage || err2.message);
              return res.status(500).send('Ошибка сервера');
            }
            res.json({ message: 'Настройки обновлены' });
          });
        }
      }
    });
  });
});

// --- Финансы: категории ---
// Получить все категории финансов пользователя
app.get('/finance/categories', authenticateToken, (req, res) => {
  const sql = 'SELECT id, name, color, type FROM finance_categories WHERE user_id = ? ORDER BY type, name';
  db.query(sql, [req.user.id], (err, results) => {
    if (err) {
      console.error('Ошибка при получении категорий:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    res.json(results);
  });
});

// Добавить категорию финансов
app.post('/finance/categories', authenticateToken, (req, res) => {
  const { name, color, type } = req.body;
  if (!name || !type) {
    return res.status(400).json({ message: 'Название и тип обязательны' });
  }
  const sql = 'INSERT INTO finance_categories (user_id, name, color, type) VALUES (?, ?, ?, ?)';
  db.query(sql, [req.user.id, name, color || '#d9c7f2', type], (err, result) => {
    if (err) {
      console.error('Ошибка при добавлении категории:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    res.json({ id: result.insertId, name, color: color || '#d9c7f2', type });
  });
});

// Обновить категорию финансов
app.put('/finance/categories/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { name, color, type } = req.body;
  const sql = 'UPDATE finance_categories SET name = ?, color = ?, type = ? WHERE id = ? AND user_id = ?';
  db.query(sql, [name, color, type, id, req.user.id], (err, result) => {
    if (err) {
      console.error('Ошибка при обновлении категории:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Категория не найдена' });
    }
    res.json({ message: 'Категория обновлена' });
  });
});

// Удалить категорию финансов
app.delete('/finance/categories/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const sql = 'DELETE FROM finance_categories WHERE id = ? AND user_id = ?';
  db.query(sql, [id, req.user.id], (err, result) => {
    if (err) {
      console.error('Ошибка при удалении категории:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Категория не найдена' });
    }
    res.json({ message: 'Категория удалена' });
  });
});

// --- Финансы: цели ---
// Получить все финансовые цели пользователя
app.get('/finance/goals', authenticateToken, (req, res) => {
  const sql = 'SELECT g.id, g.name, g.amount, g.type, g.category_id, g.completed, c.name as category FROM finance_goals g LEFT JOIN finance_categories c ON g.category_id = c.id WHERE g.user_id = ? ORDER BY g.created_at DESC';
  db.query(sql, [req.user.id], (err, results) => {
    if (err) {
      console.error('Ошибка при получении целей:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    res.json(results || []);
  });
});

// Создать финансовую цель
app.post('/finance/goals', authenticateToken, (req, res) => {
  const { name, amount, type, category } = req.body;
  if (!name || !amount || !type) {
    return res.status(400).json({ message: 'Название, сумма и тип обязательны' });
  }
  
  // Найти category_id по названию
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [req.user.id, category || 'Другое', type], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    
    const sql = 'INSERT INTO finance_goals (user_id, name, amount, type, category_id) VALUES (?, ?, ?, ?, ?)';
    db.query(sql, [req.user.id, name, Math.abs(amount), type, categoryId], (err, result) => {
      if (err) {
        console.error('Ошибка при создании цели:', err.message);
        return res.status(500).json({ message: 'Ошибка сервера' });
      }
      res.json({ 
        id: result.insertId, 
        name, 
        amount: Math.abs(amount), 
        type, 
        category_id: categoryId,
        category: category || 'Другое',
        completed: false
      });
    });
  });
});

// Обновить финансовую цель
app.put('/finance/goals/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { name, amount, type, category, completed } = req.body;
  
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [req.user.id, category || 'Другое', type], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    
    const sql = 'UPDATE finance_goals SET name = ?, amount = ?, type = ?, category_id = ?, completed = ? WHERE id = ? AND user_id = ?';
    db.query(sql, [name, Math.abs(amount), type, categoryId, completed ? 1 : 0, id, req.user.id], (err, result) => {
      if (err) {
        console.error('Ошибка при обновлении цели:', err.message);
        return res.status(500).json({ message: 'Ошибка сервера' });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Цель не найдена' });
      }
      res.json({ message: 'Цель обновлена' });
    });
  });
});

// Удалить финансовую цель
app.delete('/finance/goals/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  // Отвязать все задачи от этой цели
  db.query('UPDATE tasks SET finance_goal_id = NULL WHERE finance_goal_id = ? AND user_id = ?', [id, req.user.id], (err) => {
    if (err) {
      console.error('Ошибка при отвязке задач:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    
    const sql = 'DELETE FROM finance_goals WHERE id = ? AND user_id = ?';
    db.query(sql, [id, req.user.id], (err, result) => {
      if (err) {
        console.error('Ошибка при удалении цели:', err.message);
        return res.status(500).json({ message: 'Ошибка сервера' });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Цель не найдена' });
      }
      res.json({ message: 'Цель удалена' });
    });
  });
});

// Получить задачи для финансовой цели
app.get('/finance/goals/:id/tasks', authenticateToken, (req, res) => {
  const { id } = req.params;
  const sql = 'SELECT id, title, completed FROM tasks WHERE finance_goal_id = ? AND user_id = ?';
  db.query(sql, [id, req.user.id], (err, results) => {
    if (err) {
      console.error('Ошибка при получении задач:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    const allCompleted = results.length > 0 && results.every(t => t.completed);
    res.json({ tasks: results || [], allCompleted });
  });
});

// --- Финансы: операции ---
// Получить все операции пользователя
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
      console.error('Ошибка при получении операций:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    // Обогащаем операции названиями категорий
    const categories = {};
    const sql2 = 'SELECT id, name FROM finance_categories WHERE user_id = ?';
    db.query(sql2, [req.user.id], (err2, cats) => {
      if (err2) {
        return res.status(500).json({ message: 'Ошибка сервера' });
      }
      cats.forEach(c => { categories[c.id] = c.name; });
      const enriched = results.map(op => ({
        ...op,
        category: categories[op.category_id] || 'Другое',
        projectId: op.project_id || null,
        projectName: op.project_name || null
      }));
      res.json(enriched);
    });
  });
});

// Добавить операцию
app.post('/finance/operations', authenticateToken, (req, res) => {
  const { amount, type, date, comment, category, projectId } = req.body;
  if (!amount || !type || !date) {
    return res.status(400).json({ message: 'Сумма, тип и дата обязательны' });
  }
  
  // Найти category_id по названию
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [req.user.id, category || 'Другое', type], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    
    // include project_id column so that operations can optionally be linked to a project
    const sql = 'INSERT INTO finance_operations (user_id, category_id, amount, type, date, comment, project_id) VALUES (?, ?, ?, ?, ?, ?, ?)';
    db.query(sql, [req.user.id, categoryId, Math.abs(amount), type, date, comment || '', projectId || null], (err, result) => {
      if (err) {
        console.error('Ошибка при добавлении операции:', err.message);
        return res.status(500).json({ message: 'Ошибка сервера' });
      }
      // return project info if provided
      res.json({ 
        id: result.insertId, 
        amount: type === 'expense' ? -Math.abs(amount) : Math.abs(amount),
        type, 
        date, 
        comment: comment || '',
        category: category || 'Другое',
        projectId: projectId || null,
        projectName: null // will be filled when fetched globally
      });
    });
  });
});

// Обновить операцию
app.put('/finance/operations/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { amount, type, date, comment, category, projectId } = req.body;
  
  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [req.user.id, category || 'Другое', type], (err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;
    
    // include project_id in update so that linking can be changed
    const sql = 'UPDATE finance_operations SET category_id = ?, amount = ?, type = ?, date = ?, comment = ?, project_id = ? WHERE id = ? AND user_id = ?';
    db.query(sql, [categoryId, Math.abs(amount), type, date, comment || '', projectId || null, id, req.user.id], (err, result) => {
      if (err) {
        console.error('Ошибка при обновлении операции:', err.message);
        return res.status(500).json({ message: 'Ошибка сервера' });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Операция не найдена' });
      }
      // Вернём клиенту обновлённую операцию с именем категории и знаком суммы
      const selectSql = `SELECT fo.id, fo.amount, fo.type, fo.date, fo.comment, fc.name as category,
                                 fo.project_id, p.name AS project_name
                         FROM finance_operations fo
                         LEFT JOIN finance_categories fc ON fc.id = fo.category_id
                         LEFT JOIN projects p ON p.id = fo.project_id
                         WHERE fo.id = ? AND fo.user_id = ?`;
      db.query(selectSql, [id, req.user.id], (err2, rows) => {
        if (err2) {
          console.error('Ошибка при выборке обновлённой операции:', err2.message);
          return res.json({ message: 'Операция обновлена' });
        }
        if (!rows || rows.length === 0) return res.status(404).json({ message: 'Операция не найдена после обновления' });
        const op = rows[0];
        // вернуть amount со знаком в соответствии с типом
        op.amount = op.type === 'expense' ? -Math.abs(op.amount) : Math.abs(op.amount);
        op.category = op.category || 'Другое';
        op.projectId = op.project_id || null;
        op.projectName = op.project_name || null;
        res.json(op);
      });
    });
  });
});

// Удалить операцию
app.delete('/finance/operations/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const sql = 'DELETE FROM finance_operations WHERE id = ? AND user_id = ?';
  db.query(sql, [id, req.user.id], (err, result) => {
    if (err) {
      console.error('Ошибка при удалении операции:', err.message);
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Операция не найдена' });
    }
    res.json({ message: 'Операция удалена' });
  });
});

// Запуск сервера на порту 3001
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});
