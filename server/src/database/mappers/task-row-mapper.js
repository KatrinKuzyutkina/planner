/** Преобразование строки tasks (SQL snake_case) ↔ объект для API (camelCase). */

function taskFromRow(row) {
  return {
    id: row.id,
    title: row.title,
    dueDate: row.due_date,
    startTime: row.start_time,
    endTime: row.end_time,
    category: row.category,
    projectId: row.project_id || null,
    completed: !!row.completed,
    financeType: row.finance_type,
    financeAmount: row.finance_amount,
    financeCategory: row.finance_category,
    financeOperationId: row.finance_operation_id,
    financeGoalId: row.finance_goal_id,
  };
}

function taskBodyToDbFields(body) {
  const {
    title,
    dueDate,
    startTime,
    endTime,
    category,
    financeType,
    financeAmount,
    financeCategory,
    projectId,
  } = body;

  return {
    title,
    dueDate,
    dbStart: startTime && String(startTime).trim() !== '' ? startTime : '00:00:00',
    dbEnd: endTime && String(endTime).trim() !== '' ? endTime : '00:00:00',
    dbCategory: category && String(category).trim() !== '' ? category : null,
    dbFinanceType: financeType && String(financeType).trim() !== '' ? financeType : null,
    dbFinanceAmount: financeAmount && !isNaN(financeAmount) && financeAmount > 0 ? parseFloat(financeAmount) : null,
    dbFinanceCategory: financeCategory && String(financeCategory).trim() !== '' ? financeCategory : null,
    dbProjectId: projectId && !isNaN(projectId) ? projectId : null,
  };
}

function taskToCreatedJson(insertId, fields) {
  return {
    id: insertId,
    title: fields.title,
    dueDate: fields.dueDate,
    startTime: fields.dbStart,
    endTime: fields.dbEnd,
    category: fields.dbCategory,
    completed: false,
    financeType: fields.dbFinanceType,
    financeAmount: fields.dbFinanceAmount,
    financeCategory: fields.dbFinanceCategory,
    projectId: fields.dbProjectId,
    financeOperationId: null,
  };
}

module.exports = {
  taskFromRow,
  taskBodyToDbFields,
  taskToCreatedJson,
};
