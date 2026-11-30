function registerFinanceRoutes(app, deps) {
  const { db, authenticateToken } = deps;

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

  app.post('/finance/goals', authenticateToken, (req, res) => {
    const { name, amount, type, category } = req.body;
    if (!name || !amount || !type) {
      return res.status(400).json({ message: 'Название, сумма и тип обязательны' });
    }

    const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
    db.query(findCategorySql, [req.user.id, category || 'Другое', type], (_err, catResults) => {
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
          completed: false,
        });
      });
    });
  });

  app.put('/finance/goals/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const { name, amount, type, category, completed } = req.body;

    const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
    db.query(findCategorySql, [req.user.id, category || 'Другое', type], (_err, catResults) => {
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

  app.delete('/finance/goals/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    db.query('UPDATE tasks SET finance_goal_id = NULL WHERE finance_goal_id = ? AND user_id = ?', [id, req.user.id], (err) => {
      if (err) {
        console.error('Ошибка при отвязке задач:', err.message);
        return res.status(500).json({ message: 'Ошибка сервера' });
      }

      const sql = 'DELETE FROM finance_goals WHERE id = ? AND user_id = ?';
      db.query(sql, [id, req.user.id], (err2, result) => {
        if (err2) {
          console.error('Ошибка при удалении цели:', err2.message);
          return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (result.affectedRows === 0) {
          return res.status(404).json({ message: 'Цель не найдена' });
        }
        res.json({ message: 'Цель удалена' });
      });
    });
  });

  app.get('/finance/goals/:id/tasks', authenticateToken, (req, res) => {
    const { id } = req.params;
    const sql = 'SELECT id, title, completed FROM tasks WHERE finance_goal_id = ? AND user_id = ?';
    db.query(sql, [id, req.user.id], (err, results) => {
      if (err) {
        console.error('Ошибка при получении задач:', err.message);
        return res.status(500).json({ message: 'Ошибка сервера' });
      }
      const allCompleted = results.length > 0 && results.every((t) => t.completed);
      res.json({ tasks: results || [], allCompleted });
    });
  });

  app.get('/finance/operations', authenticateToken, (req, res) => {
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
      const categories = {};
      const sql2 = 'SELECT id, name FROM finance_categories WHERE user_id = ?';
      db.query(sql2, [req.user.id], (err2, cats) => {
        if (err2) {
          return res.status(500).json({ message: 'Ошибка сервера' });
        }
        cats.forEach((c) => { categories[c.id] = c.name; });
        const enriched = results.map((op) => ({
          ...op,
          category: categories[op.category_id] || 'Другое',
          projectId: op.project_id || null,
          projectName: op.project_name || null,
        }));
        res.json(enriched);
      });
    });
  });

  app.post('/finance/operations', authenticateToken, (req, res) => {
    const { amount, type, date, comment, category, projectId } = req.body;
    if (!amount || !type || !date) {
      return res.status(400).json({ message: 'Сумма, тип и дата обязательны' });
    }

    const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
    db.query(findCategorySql, [req.user.id, category || 'Другое', type], (_err, catResults) => {
      const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;

      const sql = 'INSERT INTO finance_operations (user_id, category_id, amount, type, date, comment, project_id) VALUES (?, ?, ?, ?, ?, ?, ?)';
      db.query(sql, [req.user.id, categoryId, Math.abs(amount), type, date, comment || '', projectId || null], (err, result) => {
        if (err) {
          console.error('Ошибка при добавлении операции:', err.message);
          return res.status(500).json({ message: 'Ошибка сервера' });
        }
        res.json({
          id: result.insertId,
          amount: type === 'expense' ? -Math.abs(amount) : Math.abs(amount),
          type,
          date,
          comment: comment || '',
          category: category || 'Другое',
          projectId: projectId || null,
          projectName: null,
        });
      });
    });
  });

  app.put('/finance/operations/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const { amount, type, date, comment, category, projectId } = req.body;

    const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
    db.query(findCategorySql, [req.user.id, category || 'Другое', type], (_err, catResults) => {
      const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;

      const sql = 'UPDATE finance_operations SET category_id = ?, amount = ?, type = ?, date = ?, comment = ?, project_id = ? WHERE id = ? AND user_id = ?';
      db.query(sql, [categoryId, Math.abs(amount), type, date, comment || '', projectId || null, id, req.user.id], (err, result) => {
        if (err) {
          console.error('Ошибка при обновлении операции:', err.message);
          return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (result.affectedRows === 0) {
          return res.status(404).json({ message: 'Операция не найдена' });
        }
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
          op.amount = op.type === 'expense' ? -Math.abs(op.amount) : Math.abs(op.amount);
          op.category = op.category || 'Другое';
          op.projectId = op.project_id || null;
          op.projectName = op.project_name || null;
          res.json(op);
        });
      });
    });
  });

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
}

module.exports = {
  registerFinanceRoutes,
};
