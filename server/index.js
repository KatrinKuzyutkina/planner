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
