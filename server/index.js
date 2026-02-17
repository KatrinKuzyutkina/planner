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
  });
}

// Регистрация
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
      completed: !!task.completed,
    }));

    console.log("Отправляем клиенту:", formattedResults);
    res.json(formattedResults);
  });
});

app.post('/tasks', authenticateToken, (req, res) => {
  const { title, dueDate, startTime, endTime, category } = req.body;

  const userId = req.user.id;
  const query = `
    INSERT INTO tasks 
    (title, due_date, start_time, end_time, category, user_id) 
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  const dbCategory = category && String(category).trim() !== '' ? category : null;
  const dbStart = startTime && String(startTime).trim() !== '' ? startTime : '00:00:00';
  const dbEnd = endTime && String(endTime).trim() !== '' ? endTime : '00:00:00';
  db.query(query, [title, dueDate, dbStart, dbEnd, dbCategory, userId], (err, result) => {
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
      completed: false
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
    res.json({ message: 'Задача успешно удалена' });
  });
});

app.put('/tasks/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  let { title, dueDate, startTime, endTime, category, completed } = req.body;

  // Гарантируем, что обязательные поля не null и не undefined
  if (!title) title = '';
  if (!dueDate) dueDate = '1970-01-01';
  if (typeof startTime === 'undefined') startTime = null;
  if (typeof endTime === 'undefined') endTime = null;
  if (typeof category === 'undefined') category = null;
  if (typeof completed === 'undefined' || completed === null) completed = 0;

  console.log(`Обновление задачи с ID ${id}:`, { title, dueDate, startTime, endTime, category, completed });

  const query = 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ?, notified = 0 WHERE id = ? AND user_id = ?';

  db.query(query, [title, dueDate, startTime, endTime, category, completed, id, req.user.id], (err, result) => {
    if (err) {
      console.error('Ошибка при обновлении задачи:', err);
      return res.status(500).json({ message: 'Ошибка сервера', error: err.sqlMessage });
    }

    if (result.affectedRows === 0) {
      console.log(`Задача с ID ${id} не найдена`);
      return res.status(404).json({ message: 'Задача не найдена' });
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
        completed
      }
    });
  });
});

app.patch('/tasks/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  let { title, dueDate, startTime, endTime, category, completed } = req.body;

  // Гарантируем, что обязательные поля не null и не undefined
  if (!title) title = '';
  if (!dueDate) dueDate = '1970-01-01';
  if (typeof startTime === 'undefined') startTime = null;
  if (typeof endTime === 'undefined') endTime = null;
  if (typeof category === 'undefined') category = null;
  if (typeof completed === 'undefined' || completed === null) completed = 0;

  console.log(`PATCH задачи с ID ${id}:`, { title, dueDate, startTime, endTime, category, completed });

  const query = 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ? WHERE id = ? AND user_id = ?';

  db.query(query, [title, dueDate, startTime, endTime, category, completed, id, req.user.id], (err, result) => {
    if (err) {
      console.error('Ошибка при обновлении задачи:', err);
      return res.status(500).json({ message: 'Ошибка сервера', error: err.sqlMessage });
    }

    if (result.affectedRows === 0) {
      console.log(`Задача с ID ${id} не найдена`);
      return res.status(404).json({ message: 'Задача не найдена' });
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
        completed
      }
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
  db.query('SELECT * FROM notes WHERE user_id = ?', [req.user.id], (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.json(results);
  });
});

app.post('/notes', authenticateToken, (req, res) => {
  const { text, category } = req.body;
  const dbCategory = category && String(category).trim() !== '' ? category : null;
  db.query('INSERT INTO notes (text, category, user_id) VALUES (?, ?, ?)', [text, dbCategory, req.user.id], (err, result) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.status(201).json({ id: result.insertId, text, category: dbCategory });
  });
});

app.put('/notes/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { text, category } = req.body;
  db.query('UPDATE notes SET text = ?, category = ? WHERE id = ? AND user_id = ?', [text, category, id, req.user.id], (err, result) => {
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
    const defaultBg = '#ffffff';
    db.query(
      'INSERT INTO settings (user_id, backgroundColor, productivityBarColor) VALUES (?, ?, ?)',
      [req.user.id, defaultBg, null],
      (err2, result2) => {
        if (err2) return res.status(500).send('Ошибка сервера');
        res.json({ id: result2.insertId, user_id: req.user.id, backgroundColor: defaultBg, productivityBarColor: null });
      }
    );
  });
});

app.put('/settings', authenticateToken, (req, res) => {
  const { backgroundColor, productivityBarColor } = req.body;
  const bg = typeof backgroundColor !== 'undefined' ? backgroundColor : '#ffffff';
  const bar = typeof productivityBarColor !== 'undefined' ? productivityBarColor : null;
  const sql = `
    INSERT INTO settings (user_id, backgroundColor, productivityBarColor)
    VALUES (?, ?, ?)
    ON DUPLICATE KEY UPDATE
      backgroundColor = VALUES(backgroundColor),
      productivityBarColor = VALUES(productivityBarColor)
  `;
  db.query(sql, [req.user.id, bg, bar], (err) => {
    if (err) {
      console.error('Ошибка при сохранении настроек:', err.sqlMessage || err.message);
      return res.status(500).send('Ошибка сервера');
    }
    res.json({ message: 'Настройки обновлены' });
  });
});

// Запуск сервера на порту 3001
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});
