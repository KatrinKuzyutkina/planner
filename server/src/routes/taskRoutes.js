function registerTaskRoutes(app, deps) {
  const {
    db,
    authenticateToken,
    createFinanceOperation,
    updateFinanceOperation,
    deleteFinanceOperation,
  } = deps;

  app.get('/tasks', authenticateToken, (req, res) => {
    const query = 'SELECT * FROM tasks WHERE user_id = ?';
    db.query(query, [req.user.id], (err, results) => {
      if (err) return res.status(500).send('Ошибка сервера');

      console.log('Сырые данные из БД:', results);

      const formattedResults = results.map((task) => ({
        id: task.id,
        title: task.title,
        dueDate: task.due_date,
        startTime: task.start_time,
        endTime: task.end_time,
        category: task.category,
        projectId: task.project_id || null,
        completed: !!task.completed,
        financeType: task.finance_type,
        financeAmount: task.finance_amount,
        financeCategory: task.finance_category,
        financeOperationId: task.finance_operation_id,
        financeGoalId: task.finance_goal_id,
      }));

      console.log('Отправляем клиенту:', formattedResults);
      res.json(formattedResults);
    });
  });

  app.post('/tasks', authenticateToken, (req, res) => {
    const { title, dueDate, startTime, endTime, category, financeType, financeAmount, financeCategory, projectId } = req.body;

    const userId = req.user.id;
    const query = `
      INSERT INTO tasks 
      (title, due_date, start_time, end_time, category, user_id, finance_type, finance_amount, finance_category, project_id) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const dbCategory = category && String(category).trim() !== '' ? category : null;
    const dbStart = startTime && String(startTime).trim() !== '' ? startTime : '00:00:00';
    const dbEnd = endTime && String(endTime).trim() !== '' ? endTime : '00:00:00';
    const dbFinanceType = financeType && String(financeType).trim() !== '' ? financeType : null;
    const dbFinanceAmount = financeAmount && !isNaN(financeAmount) && financeAmount > 0 ? parseFloat(financeAmount) : null;
    const dbFinanceCategory = financeCategory && String(financeCategory).trim() !== '' ? financeCategory : null;
    const dbProjectId = projectId && !isNaN(projectId) ? projectId : null;

    db.query(query, [title, dueDate, dbStart, dbEnd, dbCategory, userId, dbFinanceType, dbFinanceAmount, dbFinanceCategory, dbProjectId], (err, result) => {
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
        completed: false,
        financeType: dbFinanceType,
        financeAmount: dbFinanceAmount,
        financeCategory: dbFinanceCategory,
        projectId: dbProjectId,
        financeOperationId: null,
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

    const getTaskSql = 'SELECT finance_operation_id FROM tasks WHERE id = ? AND user_id = ?';
    db.query(getTaskSql, [id, req.user.id], (err, results) => {
      if (err || !results.length) {
        console.error('Ошибка при получении задачи:', err);
        return res.status(404).json({ message: 'Задача не найдена' });
      }

      const financeOperationId = results[0].finance_operation_id;

      const query = 'DELETE FROM tasks WHERE id = ? AND user_id = ?';
      db.query(query, [id, req.user.id], (err2, result) => {
        if (err2) {
          console.error('Ошибка при удалении задачи:', err2);
          return res.status(500).json({ message: 'Ошибка сервера' });
        }
        if (result.affectedRows === 0) {
          console.warn('Задача не найдена для удаления. id:', id);
          return res.status(404).json({ message: 'Задача не найдена' });
        }

        if (financeOperationId) {
          deleteFinanceOperation(req.user.id, financeOperationId, () => {
            res.json({ message: 'Задача и её финансовая операция успешно удалены' });
          });
        } else {
          res.json({ message: 'Задача успешно удалена' });
        }
      });
    });
  });

  const updateTaskHandler = (updateQueryBuilder) => (req, res) => {
    const { id } = req.params;
    let { title, dueDate, startTime, endTime, category, completed, financeType, financeAmount, financeCategory } = req.body;

    if (!title) title = '';
    if (!dueDate) dueDate = '1970-01-01';
    if (typeof startTime === 'undefined') startTime = null;
    if (typeof endTime === 'undefined') endTime = null;
    if (typeof category === 'undefined') category = null;
    if (typeof completed === 'undefined' || completed === null) completed = 0;

    console.log(`${updateQueryBuilder.logLabel} ${id}:`, { title, dueDate, startTime, endTime, category, completed, financeType, financeAmount, financeCategory });

    const getTaskSql = 'SELECT * FROM tasks WHERE id = ? AND user_id = ?';
    db.query(getTaskSql, [id, req.user.id], (err, results) => {
      if (err || !results.length) {
        console.error('Ошибка при получении задачи:', err);
        return res.status(404).json({ message: 'Задача не найдена' });
      }

      const oldTask = results[0];
      const wasCompleted = oldTask.completed;
      const nowCompleted = !!completed;
      const hasFinanceInfo = financeType && financeAmount && financeAmount > 0;

      let financeOperationId = oldTask.finance_operation_id;

      const updateQuery = updateQueryBuilder.query;
      const dbFinanceType = financeType && String(financeType).trim() !== '' ? financeType : null;
      const dbFinanceAmount = financeAmount && !isNaN(financeAmount) && financeAmount > 0 ? parseFloat(financeAmount) : null;
      const dbFinanceCategory = financeCategory && String(financeCategory).trim() !== '' ? financeCategory : null;

      const respondSuccess = () => res.json({
        message: 'Задача успешно обновлена',
        updatedTask: {
          id: parseInt(id, 10),
          title,
          dueDate,
          startTime,
          endTime,
          category,
          completed,
          financeType: dbFinanceType,
          financeAmount: dbFinanceAmount,
          financeCategory: dbFinanceCategory,
          financeOperationId,
        },
      });

      if (!wasCompleted && nowCompleted && hasFinanceInfo) {
        createFinanceOperation(req.user.id, dbFinanceType, dbFinanceAmount, dbFinanceCategory, dueDate, title, (newOpId) => {
          financeOperationId = newOpId || null;
          db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err2) => {
            if (err2) {
              console.error('Ошибка при обновлении задачи:', err2);
              return res.status(500).json({ message: 'Ошибка сервера', error: err2.sqlMessage });
            }
            console.log(`Задача с ID ${id} успешно обновлена с финансовой операцией ${financeOperationId}`);
            respondSuccess();
          });
        });
      } else if (wasCompleted && nowCompleted && hasFinanceInfo && financeOperationId) {
        updateFinanceOperation(req.user.id, financeOperationId, dbFinanceAmount, dbFinanceCategory, dbFinanceType, () => {
          db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err2) => {
            if (err2) {
              console.error('Ошибка при обновлении задачи:', err2);
              return res.status(500).json({ message: 'Ошибка сервера', error: err2.sqlMessage });
            }
            console.log(`Задача с ID ${id} успешно обновлена`);
            respondSuccess();
          });
        });
      } else if (wasCompleted && !nowCompleted && financeOperationId) {
        deleteFinanceOperation(req.user.id, financeOperationId, () => {
          financeOperationId = null;
          db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, null, id, req.user.id], (err2) => {
            if (err2) {
              console.error('Ошибка при обновлении задачи:', err2);
              return res.status(500).json({ message: 'Ошибка сервера', error: err2.sqlMessage });
            }
            console.log(`Задача с ID ${id} отмечена как не выполненная и финансовая операция удалена`);
            respondSuccess();
          });
        });
      } else {
        db.query(updateQuery, [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id], (err2) => {
          if (err2) {
            console.error('Ошибка при обновлении задачи:', err2);
            return res.status(500).json({ message: 'Ошибка сервера', error: err2.sqlMessage });
          }
          console.log(`Задача с ID ${id} успешно обновлена`);
          respondSuccess();
        });
      }
    });
  };

  app.put('/tasks/:id', authenticateToken, updateTaskHandler({
    logLabel: 'Обновление задачи с ID',
    query: 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ?, notified = 0, finance_type = ?, finance_amount = ?, finance_category = ?, finance_operation_id = ? WHERE id = ? AND user_id = ?',
  }));

  app.patch('/tasks/:id', authenticateToken, updateTaskHandler({
    logLabel: 'PATCH задачи с ID',
    query: 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ?, finance_type = ?, finance_amount = ?, finance_category = ?, finance_operation_id = ? WHERE id = ? AND user_id = ?',
  }));
}

module.exports = {
  registerTaskRoutes,
};
