const { subscriptionFromRow, toIsoOrNull, userFromRow } = require('../database/mappers/user-row-mapper');

const SUBSCRIPTION_PLANS = {
  pro: { id: 'pro', title: 'Pro', price: 499, currency: 'RUB', durationDays: 30 },
  team: { id: 'team', title: 'Team', price: 1290, currency: 'RUB', durationDays: 90 },
};

function buildSubscriptionSnapshot(userRow) {
  return subscriptionFromRow(userRow);
}

function buildUserProfile(userRow, sanitizeRole) {
  return userFromRow(userRow, sanitizeRole);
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
