function registerSettingsRoutes(app, deps) {
  const { db, authenticateToken } = deps;

  app.get('/settings', authenticateToken, (req, res) => {
    db.query('SELECT * FROM settings WHERE user_id = ? LIMIT 1', [req.user.id], (err, results) => {
      if (err) return res.status(500).send('Ошибка сервера');

      if (results && results.length > 0) {
        return res.json(results[0]);
      }

      db.query("SHOW COLUMNS FROM settings LIKE 'monthlyBudget'", (columnsErr, columnResults) => {
        if (columnsErr) {
          const defaultBg = '#ffffff';
          db.query(
            'INSERT INTO settings (user_id, backgroundColor, productivityBarColor) VALUES (?, ?, ?)',
            [req.user.id, defaultBg, null],
            (insertErr, result) => {
              if (insertErr) return res.status(500).send('Ошибка сервера');
              return res.json({
                id: result.insertId,
                user_id: req.user.id,
                backgroundColor: defaultBg,
                productivityBarColor: null,
              });
            }
          );
          return;
        }

        const hasMonthlyBudget = Array.isArray(columnResults) && columnResults.length > 0;
        const defaultBg = '#ffffff';

        if (hasMonthlyBudget) {
          const defaultMonthlyBudget = 40000;
          db.query(
            'INSERT INTO settings (user_id, backgroundColor, productivityBarColor, monthlyBudget) VALUES (?, ?, ?, ?)',
            [req.user.id, defaultBg, null, defaultMonthlyBudget],
            (insertErr, result) => {
              if (insertErr) return res.status(500).send('Ошибка сервера');
              return res.json({
                id: result.insertId,
                user_id: req.user.id,
                backgroundColor: defaultBg,
                productivityBarColor: null,
                monthlyBudget: defaultMonthlyBudget,
              });
            }
          );
          return;
        }

        db.query(
          'INSERT INTO settings (user_id, backgroundColor, productivityBarColor) VALUES (?, ?, ?)',
          [req.user.id, defaultBg, null],
          (insertErr, result) => {
            if (insertErr) return res.status(500).send('Ошибка сервера');
            return res.json({
              id: result.insertId,
              user_id: req.user.id,
              backgroundColor: defaultBg,
              productivityBarColor: null,
            });
          }
        );
      });
    });
  });

  app.put('/settings', authenticateToken, (req, res) => {
    const { backgroundColor, productivityBarColor, monthlyBudget } = req.body;

    db.query("SHOW COLUMNS FROM settings LIKE 'monthlyBudget'", (columnsErr, columnResults) => {
      const hasMonthlyBudget = !columnsErr && Array.isArray(columnResults) && columnResults.length > 0;

      db.query('SELECT * FROM settings WHERE user_id = ? LIMIT 1', [req.user.id], (err, results) => {
        if (err) {
          console.error('Ошибка при чтении настроек:', err.sqlMessage || err.message);
          return res.status(500).send('Ошибка сервера');
        }

        if (results && results.length > 0) {
          const current = results[0];
          const nextBackgroundColor = typeof backgroundColor !== 'undefined'
            ? backgroundColor
            : (current.backgroundColor || '#ffffff');
          const nextProductivityBarColor = typeof productivityBarColor !== 'undefined'
            ? productivityBarColor
            : (current.productivityBarColor || null);

          if (hasMonthlyBudget) {
            const nextMonthlyBudget = typeof monthlyBudget !== 'undefined'
              ? monthlyBudget
              : (typeof current.monthlyBudget !== 'undefined' && current.monthlyBudget !== null ? current.monthlyBudget : 40000);

            db.query(
              'UPDATE settings SET backgroundColor = ?, productivityBarColor = ?, monthlyBudget = ? WHERE user_id = ?',
              [nextBackgroundColor, nextProductivityBarColor, nextMonthlyBudget, req.user.id],
              (updateErr) => {
                if (updateErr) {
                  console.error('Ошибка при сохранении настроек:', updateErr.sqlMessage || updateErr.message);
                  return res.status(500).send('Ошибка сервера');
                }
                return res.json({ message: 'Настройки обновлены' });
              }
            );
            return;
          }

          db.query(
            'UPDATE settings SET backgroundColor = ?, productivityBarColor = ? WHERE user_id = ?',
            [nextBackgroundColor, nextProductivityBarColor, req.user.id],
            (updateErr) => {
              if (updateErr) {
                console.error('Ошибка при сохранении настроек:', updateErr.sqlMessage || updateErr.message);
                return res.status(500).send('Ошибка сервера');
              }
              return res.json({ message: 'Настройки обновлены' });
            }
          );
          return;
        }

        const initialBackgroundColor = typeof backgroundColor !== 'undefined' ? backgroundColor : '#ffffff';
        const initialProductivityBarColor = typeof productivityBarColor !== 'undefined' ? productivityBarColor : null;

        if (hasMonthlyBudget) {
          const initialMonthlyBudget = typeof monthlyBudget !== 'undefined' ? monthlyBudget : 40000;
          db.query(
            'INSERT INTO settings (user_id, backgroundColor, productivityBarColor, monthlyBudget) VALUES (?, ?, ?, ?)',
            [req.user.id, initialBackgroundColor, initialProductivityBarColor, initialMonthlyBudget],
            (insertErr) => {
              if (insertErr) {
                console.error('Ошибка при создании настроек:', insertErr.sqlMessage || insertErr.message);
                return res.status(500).send('Ошибка сервера');
              }
              return res.json({ message: 'Настройки обновлены' });
            }
          );
          return;
        }

        db.query(
          'INSERT INTO settings (user_id, backgroundColor, productivityBarColor) VALUES (?, ?, ?)',
          [req.user.id, initialBackgroundColor, initialProductivityBarColor],
          (insertErr) => {
            if (insertErr) {
              console.error('Ошибка при создании настроек:', insertErr.sqlMessage || insertErr.message);
              return res.status(500).send('Ошибка сервера');
            }
            return res.json({ message: 'Настройки обновлены' });
          }
        );
      });
    });
  });
}

module.exports = {
  registerSettingsRoutes,
};
