function registerProjectRoutes(app, deps) {
  const { db, authenticateToken } = deps;

  app.get('/projects', authenticateToken, (req, res) => {
    const sql = `
      SELECT
        p.id, p.name, p.description, p.status,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.user_id = ?) as taskCount,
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
      const projects = (results || []).map((r) => ({
        ...r,
        totalIncome: r.totalIncome || 0,
        totalExpense: r.totalExpense || 0,
        profit: (r.totalIncome || 0) - (r.totalExpense || 0),
        totalTasks: r.taskCount || 0,
        completedTasks: r.completedCount || 0,
      }));
      res.json(projects);
    });
  });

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
      res.status(201).json({ id: result.insertId, user_id: userId, name, description: description || '', status: 'active', taskCount: 0, noteCount: 0, totalIncome: 0, totalExpense: 0, profit: 0 });
    });
  });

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

  app.delete('/projects/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;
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

  app.post('/projects/:id/tasks', authenticateToken, (req, res) => {
    const projectId = req.params.id;
    const { title, dueDate, category, startTime, endTime } = req.body;
    const userId = req.user.id;
    const dbCategory = category && String(category).trim() !== '' ? category : null;
    const dbStart = startTime && String(startTime).trim() !== '' ? startTime : '00:00:00';
    const dbEnd = endTime && String(endTime).trim() !== '' ? endTime : '00:00:00';
    const sql = 'INSERT INTO tasks (title, due_date, start_time, end_time, category, user_id, project_id) VALUES (?, ?, ?, ?, ?, ?, ?)';
    db.query(sql, [title, dueDate, dbStart, dbEnd, dbCategory, userId, projectId], (err, result) => {
      if (err) {
        console.error('Ошибка при добавлении задачи в проект:', err.message);
        return res.status(500).json({ message: 'Ошибка сервера' });
      }
      res.status(201).json({ id: result.insertId, title, dueDate, startTime: dbStart, endTime: dbEnd, category: dbCategory, completed: false, projectId });
    });
  });

  app.post('/projects/:id/finance', authenticateToken, (req, res) => {
    const projectId = req.params.id;
    const { type, amount, date, comment, category } = req.body;
    const userId = req.user.id;
    if (!amount || !type || !date) {
      return res.status(400).json({ message: 'Сумма, тип и дата обязательны' });
    }
    const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
    db.query(findCategorySql, [userId, category || 'Другое', type], (_err, catResults) => {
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
      db.query('SELECT name FROM projects WHERE id = ?', [projectId], (_err2, projResults) => {
        const projectName = (projResults && projResults.length) ? projResults[0].name : null;
        res.status(201).json({ id: result.insertId, title: dbTitle, text, category: dbCategory, projectId, projectName });
      });
    });
  });
}

module.exports = {
  registerProjectRoutes,
};
