const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
app.use(cors());
app.use(express.json());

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
