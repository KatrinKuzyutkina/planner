const { db } = require('../database/mysql-connection');

function createFinanceOperation(userId, financeType, financeAmount, financeCategory, dueDate, taskTitle, callback) {
  if (!financeType || !financeAmount || financeAmount <= 0) {
    return callback(null);
  }

  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [userId, financeCategory || 'Другое', financeType], (_err, catResults) => {
    let categoryId = null;
    if (catResults && catResults.length > 0) {
      categoryId = catResults[0].id;
    }

    const insertOperationSql = 'INSERT INTO finance_operations (user_id, category_id, amount, type, date, comment) VALUES (?, ?, ?, ?, ?, ?)';
    const comment = `Задача: ${taskTitle}`;
    const operationDate = dueDate || new Date().toISOString().split('T')[0];

    db.query(insertOperationSql, [userId, categoryId, financeAmount, financeType, operationDate, comment], (err, result) => {
      if (err) {
        console.error('Ошибка при создании финансовой операции:', err.message);
        return callback(null);
      }
      callback(result.insertId);
    });
  });
}

function updateFinanceOperation(userId, operationId, financeAmount, financeCategory, financeType, callback) {
  if (!operationId) return callback();

  const findCategorySql = 'SELECT id FROM finance_categories WHERE user_id = ? AND name = ? AND type = ?';
  db.query(findCategorySql, [userId, financeCategory || 'Другое', financeType], (_err, catResults) => {
    const categoryId = catResults && catResults.length > 0 ? catResults[0].id : null;

    const updateSql = 'UPDATE finance_operations SET amount = ?, category_id = ?, type = ? WHERE id = ? AND user_id = ?';
    db.query(updateSql, [financeAmount, categoryId, financeType, operationId, userId], (err) => {
      if (err) {
        console.error('Ошибка при обновлении финансовой операции:', err.message);
      }
      callback();
    });
  });
}

function deleteFinanceOperation(userId, operationId, callback) {
  if (!operationId) return callback();

  const deleteSql = 'DELETE FROM finance_operations WHERE id = ? AND user_id = ?';
  db.query(deleteSql, [operationId, userId], (err) => {
    if (err) {
      console.error('Ошибка при удалении финансовой операции:', err.message);
    }
    callback();
  });
}

module.exports = {
  createFinanceOperation,
  updateFinanceOperation,
  deleteFinanceOperation,
};
