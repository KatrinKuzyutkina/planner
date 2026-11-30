const { taskFromRow, taskBodyToDbFields, taskToCreatedJson } = require('../../database/mappers/task-row-mapper');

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
      res.json(results.map(taskFromRow));
    });
  });

  app.post('/tasks', authenticateToken, (req, res) => {
    const fields = taskBodyToDbFields(req.body);
    const userId = req.user.id;
    const query = `
      INSERT INTO tasks 
      (title, due_date, start_time, end_time, category, user_id, finance_type, finance_amount, finance_category, project_id) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
      query,
      [
        fields.title,
        fields.dueDate,
        fields.dbStart,
        fields.dbEnd,
        fields.dbCategory,
        userId,
        fields.dbFinanceType,
        fields.dbFinanceAmount,
        fields.dbFinanceCategory,
        fields.dbProjectId,
      ],
      (err, result) => {
        if (err) {
          console.error('Ошибка при добавлении задачи:', err);
          return res.status(500).send('Ошибка сервера');
        }
        res.status(201).json(taskToCreatedJson(result.insertId, fields));
      }
    );
  });

  app.delete('/tasks/:id', authenticateToken, (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Некорректный id задачи' });
    }

    const getTaskSql = 'SELECT finance_operation_id FROM tasks WHERE id = ? AND user_id = ?';
    db.query(getTaskSql, [id, req.user.id], (err, results) => {
      if (err || !results.length) {
        return res.status(404).json({ message: 'Задача не найдена' });
      }

      const financeOperationId = results[0].finance_operation_id;
      const query = 'DELETE FROM tasks WHERE id = ? AND user_id = ?';
      db.query(query, [id, req.user.id], (err2, result) => {
        if (err2) return res.status(500).json({ message: 'Ошибка сервера' });
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Задача не найдена' });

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

    const getTaskSql = 'SELECT * FROM tasks WHERE id = ? AND user_id = ?';
    db.query(getTaskSql, [id, req.user.id], (err, results) => {
      if (err || !results.length) {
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

      const runUpdate = () => {
        db.query(
          updateQuery,
          [title, dueDate, startTime, endTime, category, completed, dbFinanceType, dbFinanceAmount, dbFinanceCategory, financeOperationId, id, req.user.id],
          (err2) => {
            if (err2) return res.status(500).json({ message: 'Ошибка сервера', error: err2.sqlMessage });
            respondSuccess();
          }
        );
      };

      if (!wasCompleted && nowCompleted && hasFinanceInfo) {
        createFinanceOperation(req.user.id, dbFinanceType, dbFinanceAmount, dbFinanceCategory, dueDate, title, (newOpId) => {
          financeOperationId = newOpId || null;
          runUpdate();
        });
      } else if (wasCompleted && nowCompleted && hasFinanceInfo && financeOperationId) {
        updateFinanceOperation(req.user.id, financeOperationId, dbFinanceAmount, dbFinanceCategory, dbFinanceType, runUpdate);
      } else if (wasCompleted && !nowCompleted && financeOperationId) {
        deleteFinanceOperation(req.user.id, financeOperationId, () => {
          financeOperationId = null;
          runUpdate();
        });
      } else {
        runUpdate();
      }
    });
  };

  app.put('/tasks/:id', authenticateToken, updateTaskHandler({
    query: 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ?, notified = 0, finance_type = ?, finance_amount = ?, finance_category = ?, finance_operation_id = ? WHERE id = ? AND user_id = ?',
  }));

  app.patch('/tasks/:id', authenticateToken, updateTaskHandler({
    query: 'UPDATE tasks SET title = ?, due_date = ?, start_time = ?, end_time = ?, category = ?, completed = ?, finance_type = ?, finance_amount = ?, finance_category = ?, finance_operation_id = ? WHERE id = ? AND user_id = ?',
  }));
}

module.exports = {
  registerTaskRoutes,
};
