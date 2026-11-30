function registerCategoryRoutes(app, deps) {
  const { db, authenticateToken } = deps;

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

    db.query('SELECT id, name FROM categories WHERE user_id = ?', [req.user.id], (err, results) => {
      if (err) {
        console.error('Ошибка при загрузке категорий:', err);
        return res.status(500).json({ message: 'Ошибка при проверке дублирования' });
      }

      const duplicate = results.find((category) => category.name.toLowerCase() === name.toLowerCase());
      if (duplicate) {
        return res.status(409).json({ message: 'Категория с таким названием уже существует' });
      }

      db.query(
        'INSERT INTO categories (name, color, user_id) VALUES (?, ?, ?)',
        [name, color, req.user.id],
        (insertErr, result) => {
          if (insertErr) {
            console.error('Ошибка при добавлении категории:', insertErr);
            return res.status(500).json({ message: 'Ошибка при добавлении категории' });
          }

          console.log('Категория добавлена:', { id: result.insertId, name, color });
          return res.status(201).json({ id: result.insertId, name, color });
        }
      );
    });
  });

  app.delete('/categories/:id', authenticateToken, (req, res) => {
    const { id } = req.params;

    db.query('SELECT name FROM categories WHERE id = ? AND user_id = ?', [id, req.user.id], (err, results) => {
      if (err) return res.status(500).send('Ошибка сервера');
      if (!results.length) return res.status(404).send('Категория не найдена');

      const categoryName = results[0].name;
      db.query('DELETE FROM tasks WHERE category = ? AND user_id = ?', [categoryName, req.user.id], (deleteTasksErr) => {
        if (deleteTasksErr) return res.status(500).send('Ошибка при удалении задач этой категории');

        db.query('DELETE FROM categories WHERE id = ? AND user_id = ?', [id, req.user.id], (deleteCategoryErr) => {
          if (deleteCategoryErr) return res.status(500).send('Ошибка сервера');
          return res.json({ message: 'Категория и все её задачи удалены' });
        });
      });
    });
  });
}

module.exports = {
  registerCategoryRoutes,
};
