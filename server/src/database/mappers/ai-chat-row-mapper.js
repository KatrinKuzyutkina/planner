/** Преобразование строк AI-чата (SQL) ↔ JSON для API. */

function aiSessionFromRow(row) {
  return {
    id: row.id,
    title: row.title,
    projectId: row.project_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function aiMessageFromRow(row) {
  return {
    role: row.role,
    content: row.content,
    createdAt: row.created_at,
  };
}

module.exports = {
  aiSessionFromRow,
  aiMessageFromRow,
};
