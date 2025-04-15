const express = require('express');
<<<<<<< HEAD
const mysql = require('mysql2');
const cors = require('cors');
=======
const cors = require('cors');
const mysql = require('mysql2/promise');
>>>>>>> 9a02766f97ed06b50c1f1d94512931c7c724058f

const app = express();
app.use(cors());
app.use(express.json());

<<<<<<< HEAD
// Настройка подключения к базе данных MySQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'zie8Ri3u', // убедитесь, что пароль верный
  database: 'task_planner',
});

// Проверка подключения к базе данных
db.connect((err) => {
  if (err) {
    console.error('Ошибка подключения к MySQL:', err.message);
    process.exit(1); // завершаем приложение при ошибке подключения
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

  const query = `
    INSERT INTO tasks 
    (title, due_date, start_time, end_time, category) 
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(query, [title, dueDate, startTime, endTime, category], (err, result) => {
    if (err) {
      console.error('Ошибка при добавлении задачи:', err);
      return res.status(500).send('Ошибка сервера');
    }

    // Возвращаем данные клиенту в привычном формате
    res.status(201).json({
      id: result.insertId,
      title,
      dueDate,
      startTime,
      endTime,
      category,
      completed: false
    });
  });
});

app.delete('/tasks/:id', (req, res) => {
  console.log("DELETE /tasks/:id", id);
  const { id } = req.params;
  const query = 'DELETE FROM tasks WHERE id = ?';
  db.query(query, [id], (err, result) => {
    if (err) {
      console.error('Ошибка при удалении задачи:', err);
      return res.status(500).send('Ошибка сервера');
    }
    res.json({ message: 'Задача успешно удалена' });
  });
});

app.put('/tasks/:id', (req, res) => {
  const { id } = req.params;
  const { title, dueDate, startTime, endTime, category, completed } = req.body;

  console.log(`Обновление задачи с ID ${id}:`, req.body);

  const query = 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ? WHERE id = ?';

  db.query(query, [title, dueDate, startTime, endTime, category, completed, id], (err, result) => {
    if (err) {
      console.error('Ошибка при обновлении задачи:', err);
      return res.status(500).json({ message: 'Ошибка сервера' });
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
  const { title, dueDate, startTime, endTime, category, completed } = req.body;

  console.log(`Обновление задачи с ID ${id}:`, req.body);

  const query = 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ? WHERE id = ?';

  db.query(query, [title, dueDate, startTime, endTime, category, completed, id], (err, result) => {
    if (err) {
      console.error('Ошибка при обновлении задачи:', err);
      return res.status(500).json({ message: 'Ошибка сервера' });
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

// Запуск сервера на порту 3001
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});
=======
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',          // ваш пользователь MySQL
  password: 'zie8Ri3u',  // ваш пароль MySQL
  database: 'task_planner'
});

// ---- Категории задач ----
app.get('/categories', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM categories');
  res.json(rows);
});
app.post('/categories', async (req, res) => {
  const { name, color, type } = req.body;
  if (!name || !color || !type) {
    return res.status(400).json({ error: 'name, color и type обязательны' });
  }
  await pool.query(
    'INSERT INTO categories (name, color, type) VALUES (?, ?, ?)',
    [name, color, type]
  );
  res.sendStatus(201);
});
app.delete('/categories/:id', async (req, res) => {
  await pool.query('DELETE FROM tasks WHERE category_id = ?', [req.params.id]);
  await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
  res.sendStatus(204);
});

// ---- Категории заметок ----
app.get('/note-categories', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM note_categories');
  res.json(rows);
});
app.post('/note-categories', async (req, res) => {
  const { name, color } = req.body;
  await pool.query('INSERT INTO note_categories (name, color) VALUES (?, ?)', [name, color]);
  res.sendStatus(201);
});
app.delete('/note-categories/:id', async (req, res) => {
  await pool.query('DELETE FROM note_categories WHERE id = ?', [req.params.id]);
  res.sendStatus(204);
});

// ---- Задачи ----
app.get('/tasks', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM tasks');
  res.json(rows);
});
app.post('/tasks', async (req, res) => {
  const { title, due_date, start_time, end_time, category_id, completed } = req.body;
  await pool.query(
    'INSERT INTO tasks (title, due_date, start_time, end_time, category_id, completed) VALUES (?, ?, ?, ?, ?, ?)',
    [title, due_date, start_time, end_time, category_id, completed]
  );
  res.sendStatus(201);
});
app.put('/tasks/:id', async (req, res) => {
  const { title, due_date, start_time, end_time, category_id, completed } = req.body;
  await pool.query(
    'UPDATE tasks SET title=?, due_date=?, start_time=?, end_time=?, category_id=?, completed=? WHERE id=?',
    [title, due_date, start_time, end_time, category_id, completed, req.params.id]
  );
  res.sendStatus(200);
});
app.delete('/tasks/:id', async (req, res) => {
  await pool.query('DELETE FROM tasks WHERE id = ?', [req.params.id]);
  res.sendStatus(204);
});

// ---- Заметки ----
app.get('/notes', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM notes');
  res.json(rows);
});
app.post('/notes', async (req, res) => {
  const { text, category_id } = req.body;
  await pool.query('INSERT INTO notes (text, category_id) VALUES (?, ?)', [text, category_id]);
  res.sendStatus(201);
});
app.put('/notes/:id', async (req, res) => {
  const { text, category_id } = req.body;
  await pool.query('UPDATE notes SET text=?, category_id=? WHERE id=?', [text, category_id, req.params.id]);
  res.sendStatus(200);
});
app.delete('/notes/:id', async (req, res) => {
  await pool.query('DELETE FROM notes WHERE id = ?', [req.params.id]);
  res.sendStatus(204);
});

// ---- Настройки ----
app.get('/settings', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM settings LIMIT 1');
  res.json(rows[0] || { bg_color: '#ffffff' });
});
app.put('/settings', async (req, res) => {
  const { bg_color } = req.body;
  const [rows] = await pool.query('SELECT * FROM settings LIMIT 1');
  if (rows.length === 0) {
    await pool.query('INSERT INTO settings (bg_color) VALUES (?)', [bg_color]);
  } else {
    await pool.query('UPDATE settings SET bg_color=? WHERE id=1', [bg_color]);
  }
  res.sendStatus(200);
});

app.listen(3001, () => {
  console.log('API server running on http://localhost:3001');
});
>>>>>>> 9a02766f97ed06b50c1f1d94512931c7c724058f
