const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../src/config/env');
const { db } = require('./memory-db');

function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (error, result) => (error ? reject(error) : resolve(result)));
  });
}

async function insertUser(username, role, password = 'secret-pass') {
  const hash = await bcrypt.hash(password, 4);
  const result = await query(
    'INSERT INTO users (username, password, role, subscription_plan, subscription_status, subscription_started_at, subscription_expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [username, hash, role, 'free', 'inactive', null, null]
  );
  return { id: result.insertId, username, role };
}

function tokenFor(user) {
  return jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET);
}

async function insertTask(userId, fields) {
  const result = await query(
    'INSERT INTO tasks (title, due_date, start_time, end_time, category, user_id, finance_type, finance_amount, finance_category, project_id, completed, finance_operation_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      fields.title,
      fields.dueDate,
      fields.startTime || '00:00:00',
      fields.endTime || '00:00:00',
      fields.category || null,
      userId,
      fields.financeType || null,
      fields.financeAmount || null,
      fields.financeCategory || null,
      fields.projectId || null,
      fields.completed ? 1 : 0,
      fields.financeOperationId || null,
    ]
  );
  return result.insertId;
}

module.exports = {
  query,
  insertUser,
  tokenFor,
  insertTask,
};
