function registerAuthRoutes(app, deps) {
  const {
    db,
    bcrypt,
    authenticateToken,
    authorizeRoles,
    generateToken,
    sanitizeRole,
    buildSubscriptionSnapshot,
    buildUserProfile,
    getPlanById,
    toIsoOrNull,
    SUBSCRIPTION_PLANS,
    getUserById,
    broadcastAdminEvent,
  } = deps;

  app.post('/auth/register', async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: 'Пароль должен быть не менее 8 символов' });
    }

    db.query('SELECT id FROM users WHERE username = ?', [username], async (err, rows) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (rows.length > 0) return res.status(409).json({ message: 'Username already exists' });

      const hash = await bcrypt.hash(password, 10);
      db.query(
        'INSERT INTO users (username, password, role, subscription_plan, subscription_status, subscription_started_at, subscription_expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [username, hash, 'user', 'free', 'inactive', null, null],
        async (err2, result) => {
          if (err2) return res.status(500).json({ message: 'Server error' });
          const user = await getUserById(result.insertId);
          const auth = generateToken(user);
          res.status(201).json({ user: buildUserProfile(user, sanitizeRole), token: auth.token, expiresAt: auth.expiresAt, expiresIn: auth.expiresIn });
        }
      );
    });
  });

  app.post('/auth/login', (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    db.query(
      'SELECT id, username, password, role, subscription_plan, subscription_status, subscription_started_at, subscription_expires_at FROM users WHERE username = ?',
      [username],
      async (err, rows) => {
        if (err) return res.status(500).json({ message: 'Server error' });
        if (!rows.length) return res.status(401).json({ message: 'Invalid credentials' });

        const userRow = rows[0];
        const isValidPassword = await bcrypt.compare(password, userRow.password);
        if (!isValidPassword) return res.status(401).json({ message: 'Invalid credentials' });

        const user = buildUserProfile(userRow, sanitizeRole);
        const auth = generateToken(user);
        res.json({ user, token: auth.token, expiresAt: auth.expiresAt, expiresIn: auth.expiresIn });
      }
    );
  });

  app.get('/auth/me', authenticateToken, async (req, res) => {
    const user = await getUserById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(buildUserProfile(user, sanitizeRole));
  });

  app.put('/auth/me', authenticateToken, async (req, res) => {
    try {
      const { username, password } = req.body || {};
      const userId = req.user.id;

      if (!username && !password) {
        return res.status(400).json({ message: 'Нечего обновлять' });
      }

      if (username) {
        db.query('SELECT id FROM users WHERE username = ? AND id != ?', [username, userId], async (err, rows) => {
          if (err) return res.status(500).json({ message: 'Ошибка сервера' });
          if (rows.length > 0) return res.status(409).json({ message: 'Логин уже занят' });

          const finishUpdate = async () => {
            if (password) {
              if (String(password).length < 8) {
                return res.status(400).json({ message: 'Пароль должен быть не менее 8 символов' });
              }

              const hash = await bcrypt.hash(password, 10);
              db.query('UPDATE users SET username = ?, password = ? WHERE id = ?', [username, hash, userId], (updateErr) => {
                if (updateErr) return res.status(500).json({ message: 'Ошибка сервера' });
                return res.json({ message: 'Профиль обновлён', username });
              });
              return;
            }

            db.query('UPDATE users SET username = ? WHERE id = ?', [username, userId], (updateErr) => {
              if (updateErr) return res.status(500).json({ message: 'Ошибка сервера' });
              return res.json({ message: 'Профиль обновлён', username });
            });
          };

          finishUpdate();
        });
        return;
      }

      if (String(password).length < 8) {
        return res.status(400).json({ message: 'Пароль должен быть не менее 8 символов' });
      }

      const hash = await bcrypt.hash(password, 10);
      db.query('UPDATE users SET password = ? WHERE id = ?', [hash, userId], (err) => {
        if (err) return res.status(500).json({ message: 'Ошибка сервера' });
        return res.json({ message: 'Пароль обновлён' });
      });
    } catch (error) {
      console.error('Ошибка при обновлении профиля:', error);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  });

  app.get('/auth/telegram-link', authenticateToken, (req, res) => {
    try {
      const token = (req.headers.authorization || '').startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : '';
      const botName = process.env.TELEGRAM_BOT_USERNAME || null;

      if (!botName) {
        return res.status(500).json({ message: 'Telegram bot username not configured on server' });
      }

      const link = `https://t.me/${botName}?start=${encodeURIComponent(token)}`;
      return res.json({ link });
    } catch (_error) {
      return res.status(500).json({ message: 'Ошибка сервера' });
    }
  });

  app.get('/admin/users', authenticateToken, authorizeRoles('admin'), (req, res) => {
    db.query(
      'SELECT id, username, role, subscription_plan, subscription_status, subscription_started_at, subscription_expires_at FROM users ORDER BY id DESC',
      (_err, rows) => {
        res.json({ users: (rows || []).map((row) => buildUserProfile(row, sanitizeRole)) });
      }
    );
  });

  app.patch('/admin/users/:id/role', authenticateToken, authorizeRoles('admin'), (req, res) => {
    const userId = Number(req.params.id);
    const nextRole = sanitizeRole(req.body?.role);
    if (!userId) return res.status(400).json({ message: 'Invalid user id' });

    db.query('UPDATE users SET role = ? WHERE id = ?', [nextRole, userId], (err, result) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (!result.affectedRows) return res.status(404).json({ message: 'User not found' });
      return res.json({ message: 'User role updated', role: nextRole });
    });
  });

  app.get('/admin/subscription-purchases', authenticateToken, authorizeRoles('admin'), async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    try {
      db.query(
        'SELECT id, user_id, username_snapshot, plan_id, plan_title, amount, currency, duration_days, subscription_expires_at, purchased_at FROM subscription_purchases ORDER BY purchased_at DESC LIMIT ?',
        [limit],
        (err, rows) => {
          if (err) return res.status(500).json({ message: 'Server error' });
          res.json({
            purchases: (rows || []).map((row) => ({
              id: row.id,
              userId: row.user_id,
              username: row.username_snapshot,
              planId: row.plan_id,
              planTitle: row.plan_title,
              amount: Number(row.amount),
              currency: row.currency,
              durationDays: row.duration_days,
              expiresAt: toIsoOrNull(row.subscription_expires_at),
              purchasedAt: toIsoOrNull(row.purchased_at),
            })),
          });
        }
      );
    } catch (error) {
      res.status(500).json({ message: error.message || 'Server error' });
    }
  });

  app.get('/subscriptions/me', authenticateToken, async (req, res) => {
    const user = await getUserById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ subscription: buildSubscriptionSnapshot(user), plans: Object.values(SUBSCRIPTION_PLANS) });
  });

  app.post('/subscriptions/purchase', authenticateToken, async (req, res) => {
    try {
      const user = await getUserById(req.user.id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      const plan = getPlanById(req.body?.planId);
      if (!plan) return res.status(400).json({ message: 'Unknown subscription plan' });

      const now = new Date();
      const currentExpiry = user.subscription_expires_at ? new Date(user.subscription_expires_at) : null;
      const startDate = currentExpiry && currentExpiry > now ? currentExpiry : now;
      const expiresAtDate = new Date(startDate.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);
      const startedAt = now.toISOString().slice(0, 19).replace('T', ' ');
      const expiresAt = expiresAtDate.toISOString().slice(0, 19).replace('T', ' ');

      db.query(
        'UPDATE users SET subscription_plan = ?, subscription_status = ?, subscription_started_at = ?, subscription_expires_at = ? WHERE id = ?',
        [plan.id, 'active', startedAt, expiresAt, req.user.id],
        (err) => {
          if (err) return res.status(500).json({ message: 'Server error' });

          db.query(
            'INSERT INTO subscription_purchases (user_id, username_snapshot, plan_id, plan_title, amount, currency, duration_days, subscription_expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [req.user.id, user.username, plan.id, plan.title, plan.price, plan.currency, plan.durationDays, expiresAt],
            async (insertErr, purchaseResult) => {
              if (insertErr) return res.status(500).json({ message: 'Server error' });

              const updatedUser = await getUserById(req.user.id);
              const purchase = {
                id: purchaseResult.insertId,
                userId: req.user.id,
                username: user.username,
                planId: plan.id,
                planTitle: plan.title,
                amount: plan.price,
                currency: plan.currency,
                durationDays: plan.durationDays,
                expiresAt: updatedUser?.subscription_expires_at ? toIsoOrNull(updatedUser.subscription_expires_at) : toIsoOrNull(expiresAt),
                purchasedAt: toIsoOrNull(new Date()),
              };

              broadcastAdminEvent('subscription:purchased', purchase);

              res.status(201).json({
                message: 'Subscription purchased successfully',
                purchase,
                user: updatedUser ? buildUserProfile(updatedUser, sanitizeRole) : buildUserProfile(user, sanitizeRole),
              });
            }
          );
        }
      );
    } catch (error) {
      res.status(500).json({ message: error.message || 'Server error' });
    }
  });
}

module.exports = {
  registerAuthRoutes,
};
