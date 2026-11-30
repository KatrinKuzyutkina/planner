/** Преобразование строки users (SQL) ↔ профиль для API. */

function toIsoOrNull(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function subscriptionFromRow(userRow) {
  return {
    plan: userRow?.subscription_plan || 'free',
    status: userRow?.subscription_status || 'inactive',
    startedAt: toIsoOrNull(userRow?.subscription_started_at),
    expiresAt: toIsoOrNull(userRow?.subscription_expires_at),
  };
}

function userFromRow(userRow, sanitizeRole) {
  return {
    id: userRow.id,
    username: userRow.username,
    role: sanitizeRole(userRow.role),
    subscription: subscriptionFromRow(userRow),
  };
}

module.exports = {
  toIsoOrNull,
  subscriptionFromRow,
  userFromRow,
};
