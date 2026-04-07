const SUBSCRIPTION_PLANS = {
  pro: { id: 'pro', title: 'Pro', price: 499, currency: 'RUB', durationDays: 30 },
  team: { id: 'team', title: 'Team', price: 1290, currency: 'RUB', durationDays: 90 },
};

function toIsoOrNull(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function buildSubscriptionSnapshot(userRow) {
  return {
    plan: userRow?.subscription_plan || 'free',
    status: userRow?.subscription_status || 'inactive',
    startedAt: toIsoOrNull(userRow?.subscription_started_at),
    expiresAt: toIsoOrNull(userRow?.subscription_expires_at),
  };
}

function buildUserProfile(userRow, sanitizeRole) {
  return {
    id: userRow.id,
    username: userRow.username,
    role: sanitizeRole(userRow.role),
    subscription: buildSubscriptionSnapshot(userRow),
  };
}

function getPlanById(planId) {
  return SUBSCRIPTION_PLANS[String(planId || '').trim().toLowerCase()] || null;
}

module.exports = {
  SUBSCRIPTION_PLANS,
  toIsoOrNull,
  buildSubscriptionSnapshot,
  buildUserProfile,
  getPlanById,
};
