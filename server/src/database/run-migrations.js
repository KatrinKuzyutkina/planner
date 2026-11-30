const { dbQuery } = require('./mysql-connection');

async function ensureUsersRoleColumn() {
  try {
    await dbQuery("ALTER TABLE users ADD COLUMN role ENUM('user','admin') NOT NULL DEFAULT 'user' AFTER password");
  } catch (_) {}
}

async function ensureUsersSubscriptionColumns() {
  try {
    await dbQuery("ALTER TABLE users ADD COLUMN subscription_plan VARCHAR(64) NOT NULL DEFAULT 'free' AFTER role");
  } catch (_) {}
  try {
    await dbQuery("ALTER TABLE users ADD COLUMN subscription_status ENUM('inactive','active') NOT NULL DEFAULT 'inactive' AFTER subscription_plan");
  } catch (_) {}
  try {
    await dbQuery('ALTER TABLE users ADD COLUMN subscription_started_at DATETIME NULL AFTER subscription_status');
  } catch (_) {}
  try {
    await dbQuery('ALTER TABLE users ADD COLUMN subscription_expires_at DATETIME NULL AFTER subscription_started_at');
  } catch (_) {}
}

async function ensureSubscriptionStorage() {
  await dbQuery("CREATE TABLE IF NOT EXISTS subscription_purchases (" +
    " id INT AUTO_INCREMENT PRIMARY KEY," +
    " user_id INT NOT NULL," +
    " username_snapshot VARCHAR(255) NOT NULL," +
    " plan_id VARCHAR(64) NOT NULL," +
    " plan_title VARCHAR(255) NOT NULL," +
    " amount DECIMAL(10,2) NOT NULL," +
    " currency VARCHAR(16) NOT NULL DEFAULT 'RUB'," +
    " duration_days INT NOT NULL," +
    " subscription_expires_at DATETIME NOT NULL," +
    " purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP," +
    " INDEX idx_subscription_purchases_user_time (user_id, purchased_at)," +
    " INDEX idx_subscription_purchases_time (purchased_at)" +
    ")");
}

async function runCoreMigrations() {
  await ensureUsersRoleColumn();
  await ensureUsersSubscriptionColumns();
  await ensureSubscriptionStorage();
}

module.exports = {
  ensureUsersRoleColumn,
  ensureUsersSubscriptionColumns,
  ensureSubscriptionStorage,
  runCoreMigrations,
};
