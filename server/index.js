const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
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

app.get('/tasks', (req, res) => {
  const query = 'SELECT * FROM tasks';
  db.query(query, (err, results) => {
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

app.post('/tasks', (req, res) => {
  const { title, dueDate, startTime, endTime, category } = req.body;

  // Всегда используем user_id = 1
  const userId = 1;
  const query = `
    INSERT INTO tasks 
    (title, due_date, start_time, end_time, category, user_id) 
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  const dbCategory = category && category.trim() !== '' ? category : null;
  db.query(query, [title, dueDate, startTime, endTime, dbCategory, userId], (err, result) => {
    if (err) {
      console.error('Ошибка при добавлении задачи:', err);
      return res.status(500).send('Ошибка сервера');
    }

    res.status(201).json({
      id: result.insertId,
      title,
      dueDate,
      startTime,
      endTime,
      category: dbCategory,
      completed: false
    });
  });
});

app.delete('/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    console.error('Некорректный id задачи:', req.params.id);
    return res.status(400).json({ message: 'Некорректный id задачи' });
  }
  console.log('DELETE /tasks/:id', id);
  const query = 'DELETE FROM tasks WHERE id = ?';
  db.query(query, [id], (err, result) => {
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

app.put('/tasks/:id', (req, res) => {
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

  const query = 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ?, notified = 0 WHERE id = ?';

  db.query(query, [title, dueDate, startTime, endTime, category, completed, id], (err, result) => {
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

app.patch('/tasks/:id', (req, res) => {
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

  const query = 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ? WHERE id = ?';

  db.query(query, [title, dueDate, startTime, endTime, category, completed, id], (err, result) => {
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
app.get('/categories', (req, res) => {
  db.query('SELECT * FROM categories', (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.json(results);
  });
});

app.post('/categories', (req, res) => {
  const { name, color } = req.body;
  db.query('INSERT INTO categories (name, color) VALUES (?, ?)', [name, color], (err, result) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.status(201).json({ id: result.insertId, name, color });
  });
});

app.delete('/categories/:id', (req, res) => {
  const { id } = req.params;
  db.query('SELECT name FROM categories WHERE id = ?', [id], (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    if (!results.length) return res.status(404).send('Категория не найдена');
    const catName = results[0].name;
    db.query('DELETE FROM tasks WHERE category = ?', [catName], (err) => {
      if (err) return res.status(500).send('Ошибка при удалении задач этой категории');
      db.query('DELETE FROM categories WHERE id = ?', [id], (err) => {
        if (err) return res.status(500).send('Ошибка сервера');
        res.json({ message: 'Категория и все её задачи удалены' });
      });
    });
  });
})

// --- Категории заметок ---
app.get('/note-categories', (req, res) => {
  db.query('SELECT * FROM note_categories', (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.json(results);
  });
});

app.post('/note-categories', (req, res) => {
  const { name, color } = req.body;
  db.query('INSERT INTO note_categories (name, color) VALUES (?, ?)', [name, color], (err, result) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.status(201).json({ id: result.insertId, name, color });
  });
});

app.delete('/note-categories/:id', (req, res) => {
  const { id } = req.params;
  db.query('DELETE FROM note_categories WHERE id = ?', [id], (err) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.json({ message: 'Категория заметок удалена' });
  });
});

// --- Заметки ---
app.get('/notes', (req, res) => {
  db.query('SELECT * FROM notes', (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.json(results);
  });
});

app.post('/notes', (req, res) => {
  const { text, category } = req.body;
  db.query('INSERT INTO notes (text, category) VALUES (?, ?)', [text, category], (err, result) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.status(201).json({ id: result.insertId, text, category });
  });
});

app.put('/notes/:id', (req, res) => {
  const { id } = req.params;
  const { text, category } = req.body;
  db.query('UPDATE notes SET text = ?, category = ? WHERE id = ?', [text, category, id], (err) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.json({ message: 'Заметка обновлена' });
  });
});

app.delete('/notes/:id', (req, res) => {
  const { id } = req.params;
  db.query('DELETE FROM notes WHERE id = ?', [id], (err) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.json({ message: 'Заметка удалена' });
  });
});

// --- Настройки (цвет фона) ---
app.get('/settings', (req, res) => {
  db.query('SELECT * FROM settings LIMIT 1', (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    res.json(results[0] || {});
  });
});

app.put('/settings', (req, res) => {
  const { backgroundColor, productivityBarColor } = req.body;
  db.query('SELECT * FROM settings WHERE id = 1', (err, results) => {
    if (err) return res.status(500).send('Ошибка сервера');
    const current = results[0] || {};
    const newBackground = typeof backgroundColor !== 'undefined' ? backgroundColor : current.backgroundColor;
    const newBarColor = typeof productivityBarColor !== 'undefined' ? productivityBarColor : current.productivityBarColor;
    db.query(
      'UPDATE settings SET backgroundColor = ?, productivityBarColor = ? WHERE id = 1',
      [newBackground, newBarColor],
      (err) => {
        if (err) return res.status(500).send('Ошибка сервера');
        res.json({ message: 'Настройки обновлены' });
      }
    );
  });
});

// Запуск сервера на порту 3001
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});
