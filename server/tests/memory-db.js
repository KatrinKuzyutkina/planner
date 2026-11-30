const tableNames = [
  'users',
  'tasks',
  'notes',
  'projects',
  'categories',
  'note_categories',
  'finance_operations',
  'finance_categories',
  'ai_chat_sessions',
  'ai_chat_messages',
  'subscription_purchases',
  'finance_goals',
];

const tables = {};
const sequences = {};

function reset() {
  tableNames.forEach((name) => {
    tables[name] = [];
    sequences[name] = 1;
  });
}

reset();

function same(left, right) {
  if (left == null || right == null) return left == null && right == null;
  if (String(left) === String(right)) return true;
  const leftNumber = Number(left);
  const rightNumber = Number(right);
  return !Number.isNaN(leftNumber) && !Number.isNaN(rightNumber) && leftNumber === rightNumber;
}

function columnName(token) {
  return String(token || '').trim().replace(/^[a-z]+\./i, '');
}

function whereMatches(row, whereSql, params) {
  if (!whereSql) return true;
  const clauses = whereSql.split(/\s+AND\s+/i);
  let index = 0;
  return clauses.every((clause) => {
    if (/IS NULL/i.test(clause)) {
      return row[columnName(clause.split(/\s+/)[0])] == null;
    }
    if (/!=|<>/.test(clause)) {
      const name = columnName(clause.split(/!=|<>/)[0]);
      const expected = params[index];
      index += 1;
      return !same(row[name], expected);
    }
    const name = columnName(clause.split('=')[0]);
    const expected = params[index];
    index += 1;
    return same(row[name], expected);
  });
}

function insert(sql, params) {
  const match = sql.match(/INSERT INTO (\w+) \(([^)]+)\)/i);
  if (!match) throw new Error(`Unsupported INSERT: ${sql}`);
  const table = match[1];
  const columns = match[2].split(',').map((column) => column.trim());
  const row = { id: sequences[table] };
  sequences[table] += 1;
  columns.forEach((column, index) => {
    row[column] = params[index];
  });
  tables[table].push(row);
  return { insertId: row.id, affectedRows: 1 };
}

function update(sql, params) {
  const match = sql.match(/UPDATE (\w+) SET (.+) WHERE (.+)/i);
  if (!match) throw new Error(`Unsupported UPDATE: ${sql}`);
  const table = match[1];
  const assignments = match[2].split(',').map((part) => part.trim());
  const placeholderCount = assignments.filter((item) => /=\s*\?/.test(item)).length;
  const setValues = params.slice(0, placeholderCount);
  const whereValues = params.slice(placeholderCount);
  const matched = tables[table].filter((row) => whereMatches(row, match[3], whereValues));
  matched.forEach((row) => {
    let index = 0;
    assignments.forEach((assignment) => {
      const [rawColumn, rawValue] = assignment.split('=').map((part) => part.trim());
      const column = columnName(rawColumn);
      if (rawValue === '?') {
        row[column] = setValues[index];
        index += 1;
      } else if (/^NULL$/i.test(rawValue)) row[column] = null;
      else if (/CURRENT_TIMESTAMP/i.test(rawValue)) row[column] = new Date().toISOString();
      else row[column] = rawValue.replace(/['"]/g, '');
    });
  });
  return { affectedRows: matched.length };
}

function remove(sql, params) {
  const match = sql.match(/DELETE FROM (\w+)(?: WHERE (.+))?/i);
  if (!match) throw new Error(`Unsupported DELETE: ${sql}`);
  const table = match[1];
  const before = tables[table].length;
  tables[table] = tables[table].filter((row) => !whereMatches(row, match[2], params));
  return { affectedRows: before - tables[table].length };
}

function pick(row, selectList) {
  if (selectList.trim() === '*') return { ...row };
  const result = {};
  selectList.split(',').forEach((piece) => {
    const part = piece.trim();
    const alias = part.match(/^(?:[a-z]+\.)?([a-z0-9_]+)\s+AS\s+([a-z0-9_]+)$/i);
    if (alias) {
      result[alias[2]] = row[alias[1]];
      return;
    }
    const name = columnName(part);
    result[name] = row[name];
  });
  return result;
}

function selectJoined(sql, params) {
  if (sql.includes('FROM notes n')) {
    const userId = params[params.length - 1];
    return tables.notes.filter((note) => same(note.user_id, userId)).map((note) => {
      const project = tables.projects.find((item) => same(item.id, note.project_id) && same(item.user_id, params[0]));
      return {
        id: note.id,
        title: note.title,
        text: note.text,
        category: note.category,
        project_id: note.project_id,
        projectName: project ? project.name : null,
      };
    });
  }

  if (sql.includes('FROM finance_operations fo') && sql.includes('WHERE fo.project_id')) {
    return tables.finance_operations
      .filter((operation) => same(operation.project_id, params[0]) && same(operation.user_id, params[1]))
      .map((operation) => {
        const category = tables.finance_categories.find((item) => same(item.id, operation.category_id));
        return {
          id: operation.id,
          amount: operation.amount,
          type: operation.type,
          date: operation.date,
          comment: operation.comment,
          category: category ? category.name : null,
        };
      });
  }

  if (sql.includes('FROM finance_operations fo') && sql.includes('WHERE fo.user_id')) {
    return tables.finance_operations
      .filter((operation) => same(operation.user_id, params[0]))
      .map((operation) => {
        const project = tables.projects.find((item) => same(item.id, operation.project_id));
        return {
          ...operation,
          project_name: project ? project.name : null,
        };
      });
  }

  if (sql.includes('FROM finance_goals g')) {
    return tables.finance_goals
      .filter((goal) => same(goal.user_id, params[0]))
      .map((goal) => {
        const category = tables.finance_categories.find((item) => same(item.id, goal.category_id));
        return { ...goal, category: category ? category.name : null };
      });
  }

  if (sql.includes('WHERE fo.id = ? AND fo.user_id = ?')) {
    return tables.finance_operations
      .filter((operation) => same(operation.id, params[0]) && same(operation.user_id, params[1]))
      .map((operation) => {
        const category = tables.finance_categories.find((item) => same(item.id, operation.category_id));
        const project = tables.projects.find((item) => same(item.id, operation.project_id));
        return {
          ...operation,
          category: category ? category.name : null,
          project_name: project ? project.name : null,
        };
      });
  }

  throw new Error(`Unsupported JOIN: ${sql}`);
}

function selectProjectCards(params) {
  const userId = params[5];
  return tables.projects.filter((project) => same(project.user_id, userId)).map((project) => {
    const projectTasks = tables.tasks.filter((task) => same(task.project_id, project.id) && same(task.user_id, params[0]));
    const projectNotes = tables.notes.filter((note) => same(note.project_id, project.id) && same(note.user_id, params[2]));
    const operations = tables.finance_operations.filter((operation) => same(operation.project_id, project.id) && same(operation.user_id, params[3]));
    const totalIncome = operations
      .filter((operation) => operation.type === 'income')
      .reduce((sum, operation) => sum + Math.abs(Number(operation.amount) || 0), 0);
    const totalExpense = operations
      .filter((operation) => operation.type === 'expense')
      .reduce((sum, operation) => sum + Math.abs(Number(operation.amount) || 0), 0);
    return {
      ...project,
      taskCount: projectTasks.length,
      completedCount: projectTasks.filter((task) => Number(task.completed) === 1).length,
      noteCount: projectNotes.length,
      totalIncome,
      totalExpense,
    };
  });
}

function select(sql, params) {
  if (sql.includes('as taskCount')) return selectProjectCards(params.slice());
  if (/JOIN/i.test(sql)) return selectJoined(sql, params.slice());
  const values = params.slice();
  let text = sql;
  let limit = null;
  const limitMatch = text.match(/\sLIMIT\s+(\d+|\?)\s*$/i);
  if (limitMatch) {
    limit = limitMatch[1] === '?' ? Number(values.pop()) : Number(limitMatch[1]);
    text = text.slice(0, limitMatch.index);
  }
  const orderDesc = /ORDER BY id DESC/i.test(text) || /ORDER BY updated_at DESC/i.test(text) || /ORDER BY fo\.date DESC/i.test(text);
  text = text.replace(/\sORDER BY .+$/i, '');
  const match = text.match(/^SELECT (.+) FROM (\w+)(?:\s+[a-z]+)?(?: WHERE (.+))?$/i);
  if (!match) throw new Error(`Unsupported SELECT: ${sql}`);
  let rows = tables[match[2]].filter((row) => whereMatches(row, match[3], values));
  if (orderDesc) rows = rows.slice().sort((left, right) => Number(right.id) - Number(left.id));
  rows = rows.map((row) => pick(row, match[1]));
  if (limit != null) rows = rows.slice(0, limit);
  return rows;
}

function run(sql, params) {
  const text = String(sql).replace(/\s+/g, ' ').trim();
  if (/^INSERT /i.test(text)) return insert(text, params);
  if (/^UPDATE /i.test(text)) return update(text, params);
  if (/^DELETE /i.test(text)) return remove(text, params);
  if (/^SELECT /i.test(text)) return select(text, params);
  throw new Error(`Unsupported SQL: ${text}`);
}

function query(sql, params, callback) {
  let values = params;
  let done = callback;
  if (typeof params === 'function') {
    done = params;
    values = [];
  }
  try {
    const result = run(sql, values || []);
    process.nextTick(() => done(null, result));
  } catch (error) {
    process.nextTick(() => done(error));
  }
}

function dbQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    query(sql, params, (error, rows) => {
      if (error) reject(error);
      else resolve(rows);
    });
  });
}

const db = { query };

module.exports = {
  db,
  dbQuery,
  reset,
  tables,
};
