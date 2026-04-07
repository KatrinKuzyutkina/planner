function registerNoteRoutes(app, deps) {
  const { db, authenticateToken } = deps;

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

    db.query('SELECT id, name FROM note_categories WHERE user_id = ?', [req.user.id], (err, results) => {
      if (err) {
        console.error('Ошибка при загрузке категорий заметок:', err);
        return res.status(500).json({ message: 'Ошибка при проверке дублирования' });
      }

      const duplicate = results.find((category) => category.name.toLowerCase() === name.toLowerCase());
      if (duplicate) {
        return res.status(409).json({ message: 'Категория с таким названием уже существует' });
      }

      db.query(
        'INSERT INTO note_categories (name, color, user_id) VALUES (?, ?, ?)',
        [name, color, req.user.id],
        (insertErr, result) => {
          if (insertErr) {
            console.error('Ошибка при добавлении категории заметок:', insertErr);
            return res.status(500).json({ message: 'Ошибка при добавлении категории' });
          }

          console.log('Категория заметок добавлена:', { id: result.insertId, name, color });
          return res.status(201).json({ id: result.insertId, name, color });
        }
      );
    });
  });

  app.delete('/note-categories/:id', authenticateToken, (req, res) => {
    const { id } = req.params;

    db.query('DELETE FROM note_categories WHERE id = ? AND user_id = ?', [id, req.user.id], (err, result) => {
      if (err) return res.status(500).send('Ошибка сервера');
      if (result.affectedRows === 0) return res.status(404).json({ message: 'Категория заметок не найдена' });
      return res.json({ message: 'Категория заметок удалена' });
    });
  });

  app.get('/notes', authenticateToken, (req, res) => {
    db.query(
      `
        SELECT n.id, n.title, n.text, n.category, n.project_id, p.name as projectName
        FROM notes n
        LEFT JOIN projects p ON n.project_id = p.id AND p.user_id = ?
        WHERE n.user_id = ?
      `,
      [req.user.id, req.user.id],
      (err, results) => {
        if (err) return res.status(500).send('Ошибка сервера');
        res.json(results);
      }
    );
  });

  app.post('/notes', authenticateToken, (req, res) => {
    const { title, text, category } = req.body;
    const dbCategory = category && String(category).trim() !== '' ? category : null;
    const dbTitle = title && String(title).trim() !== '' ? title : null;

    db.query(
      'INSERT INTO notes (title, text, category, user_id) VALUES (?, ?, ?, ?)',
      [dbTitle, text, dbCategory, req.user.id],
      (err, result) => {
        if (err) return res.status(500).send('Ошибка сервера');
        return res.status(201).json({ id: result.insertId, title: dbTitle, text, category: dbCategory });
      }
    );
  });

  app.put('/notes/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const { title, text, category } = req.body;

    db.query(
      'UPDATE notes SET title = ?, text = ?, category = ? WHERE id = ? AND user_id = ?',
      [title, text, category, id, req.user.id],
      (err, result) => {
        if (err) return res.status(500).send('Ошибка сервера');
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Заметка не найдена' });
        return res.json({ message: 'Заметка обновлена' });
      }
    );
  });

  app.delete('/notes/:id', authenticateToken, (req, res) => {
    const { id } = req.params;

    db.query('DELETE FROM notes WHERE id = ? AND user_id = ?', [id, req.user.id], (err, result) => {
      if (err) return res.status(500).send('Ошибка сервера');
      if (result.affectedRows === 0) return res.status(404).json({ message: 'Заметка не найдена' });
      return res.json({ message: 'Заметка удалена' });
    });
  });
}

module.exports = {
  registerNoteRoutes,
};
