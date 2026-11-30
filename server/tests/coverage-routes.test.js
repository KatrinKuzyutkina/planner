jest.mock('../src/database/mysql-connection', () => require('./memory-db'));

const request = require('supertest');
const { reset } = require('./memory-db');
const { createApp, savedMessages } = require('./create-app');
const { query, insertUser, tokenFor } = require('./helpers');

let app;

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

beforeEach(() => {
  reset();
  savedMessages.length = 0;
  process.env.NEURO_API_KEY = 'test-key';
  global.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: 'Короткий ответ' } }] }),
  }));
  app = createApp();
});

describe('дополнительные маршруты для покрытия', () => {
  test('профиль, роль и подписка читаются и сохраняются', async () => {
    const kate = await insertUser('kate', 'user');
    const ivan = await insertUser('ivan', 'user');
    const admin = await insertUser('admin', 'admin');
    const kateToken = tokenFor(kate);
    const adminToken = tokenFor(admin);

    const missing = await request(app).post('/auth/register').send({ username: 'new' });
    expect(missing.status).toBe(400);

    const shortPassword = await request(app).post('/auth/register').send({ username: 'new', password: '123' });
    expect(shortPassword.status).toBe(400);

    const me = await request(app).get('/auth/me').set(auth(kateToken));
    expect(me.status).toBe(200);
    expect(me.body.username).toBe('kate');

    const emptyUpdate = await request(app).put('/auth/me').set(auth(kateToken)).send({});
    expect(emptyUpdate.status).toBe(400);

    const shortUpdate = await request(app).put('/auth/me').set(auth(kateToken)).send({ password: '123' });
    expect(shortUpdate.status).toBe(400);

    const taken = await request(app).put('/auth/me').set(auth(kateToken)).send({ username: 'ivan' });
    expect(taken.status).toBe(409);

    const renamed = await request(app).put('/auth/me').set(auth(kateToken)).send({ username: 'kate2' });
    expect(renamed.status).toBe(200);
    expect(renamed.body.username).toBe('kate2');

    const password = await request(app).put('/auth/me').set(auth(kateToken)).send({
      username: 'kate2',
      password: 'new-secret',
    });
    expect(password.status).toBe(200);

    const passwordOnly = await request(app).put('/auth/me').set(auth(tokenFor(ivan))).send({
      password: 'another-secret',
    });
    expect(passwordOnly.status).toBe(200);
    expect(passwordOnly.body.message).toBe('Пароль обновлён');

    const badId = await request(app).patch('/admin/users/abc/role').set(auth(adminToken)).send({ role: 'admin' });
    expect(badId.status).toBe(400);

    const missingUser = await request(app).patch('/admin/users/999/role').set(auth(adminToken)).send({ role: 'admin' });
    expect(missingUser.status).toBe(404);

    const role = await request(app).patch(`/admin/users/${kate.id}/role`).set(auth(adminToken)).send({ role: 'admin' });
    expect(role.status).toBe(200);
    expect(role.body.role).toBe('admin');

    const plans = await request(app).get('/subscriptions/me').set(auth(kateToken));
    expect(plans.status).toBe(200);
    expect(plans.body.plans.map((plan) => plan.id)).toEqual(expect.arrayContaining(['pro', 'team']));

    const unknownPlan = await request(app).post('/subscriptions/purchase').set(auth(kateToken)).send({ planId: 'nope' });
    expect(unknownPlan.status).toBe(400);

    const purchase = await request(app).post('/subscriptions/purchase').set(auth(kateToken)).send({ planId: 'pro' });
    expect(purchase.status).toBe(201);
    expect(purchase.body.purchase.planId).toBe('pro');
    expect(purchase.body.purchase.amount).toBe(499);

    const purchases = await request(app).get('/admin/subscription-purchases?limit=10').set(auth(adminToken));
    expect(purchases.status).toBe(200);
    expect(purchases.body.purchases).toHaveLength(1);
    expect(purchases.body.purchases[0].username).toBe('kate2');
  });

  test('категории, заметки и проект проходят создание, правку и удаление', async () => {
    const kate = await insertUser('kate', 'user');
    const token = tokenFor(kate);

    const createdCategory = await request(app).post('/categories').set(auth(token)).send({ name: 'Учёба', color: '#d9c7f2' });
    expect(createdCategory.status).toBe(201);

    const categories = await request(app).get('/categories').set(auth(token));
    expect(categories.status).toBe(200);
    expect(categories.body).toHaveLength(1);

    const removedCategory = await request(app).delete(`/categories/${createdCategory.body.id}`).set(auth(token));
    expect(removedCategory.status).toBe(200);

    const missingCategory = await request(app).delete('/categories/999').set(auth(token));
    expect(missingCategory.status).toBe(404);

    const noteCategory = await request(app).post('/note-categories').set(auth(token)).send({ name: 'Идеи', color: '#eee' });
    expect(noteCategory.status).toBe(201);
    const noteCategories = await request(app).get('/note-categories').set(auth(token));
    expect(noteCategories.body).toHaveLength(1);
    const duplicateNoteCategory = await request(app).post('/note-categories').set(auth(token)).send({ name: 'идеи' });
    expect(duplicateNoteCategory.status).toBe(409);

    const note = await request(app).post('/notes').set(auth(token)).send({ title: '  ', text: 'Текст', category: '' });
    expect(note.status).toBe(201);
    expect(note.body.title).toBeNull();

    const updatedNote = await request(app).put(`/notes/${note.body.id}`).set(auth(token)).send({
      title: 'Конспект',
      text: 'Новый текст',
      category: 'Идеи',
    });
    expect(updatedNote.status).toBe(200);

    const missingNote = await request(app).put('/notes/999').set(auth(token)).send({ title: 'Нет', text: '', category: null });
    expect(missingNote.status).toBe(404);

    const deletedNote = await request(app).delete(`/notes/${note.body.id}`).set(auth(token));
    expect(deletedNote.status).toBe(200);
    const deletedMissing = await request(app).delete('/notes/999').set(auth(token));
    expect(deletedMissing.status).toBe(404);

    const deletedNoteCategory = await request(app).delete(`/note-categories/${noteCategory.body.id}`).set(auth(token));
    expect(deletedNoteCategory.status).toBe(200);

    const emptyProject = await request(app).post('/projects').set(auth(token)).send({ name: '   ' });
    expect(emptyProject.status).toBe(400);

    const project = await request(app).post('/projects').set(auth(token)).send({ name: 'Курсовая', description: 'Отчёт' });
    expect(project.status).toBe(201);

    const emptyChange = await request(app).put(`/projects/${project.body.id}`).set(auth(token)).send({});
    expect(emptyChange.status).toBe(400);

    const renamedProject = await request(app).put(`/projects/${project.body.id}`).set(auth(token)).send({
      name: 'Курсовая 2',
      description: 'Черновик',
      status: 'active',
    });
    expect(renamedProject.status).toBe(200);

    const missingProject = await request(app).put('/projects/999').set(auth(token)).send({ name: 'Нет' });
    expect(missingProject.status).toBe(404);

    const projectTask = await request(app).post(`/projects/${project.body.id}/tasks`).set(auth(token)).send({
      title: 'Глава 1',
      dueDate: '2026-04-01',
      category: 'Учёба',
      startTime: '10:00',
      endTime: '',
    });
    expect(projectTask.status).toBe(201);

    const projectNote = await request(app).post(`/projects/${project.body.id}/notes`).set(auth(token)).send({
      title: 'Заметка',
      text: 'Абзац',
      category: 'Идеи',
    });
    expect(projectNote.status).toBe(201);
    expect(projectNote.body.projectName).toBe('Курсовая 2');

    const projectFinance = await request(app).post(`/projects/${project.body.id}/finance`).set(auth(token)).send({
      type: 'income',
      amount: 500,
      date: '2026-04-02',
      comment: 'Стипендия',
      category: 'Учёба',
    });
    expect(projectFinance.status).toBe(200);
    expect(projectFinance.body.amount).toBe(500);

    const missingFinance = await request(app).post(`/projects/${project.body.id}/finance`).set(auth(token)).send({ type: 'income' });
    expect(missingFinance.status).toBe(400);

    const cards = await request(app).get('/projects').set(auth(token));
    expect(cards.status).toBe(200);
    expect(cards.body[0].name).toBe('Курсовая 2');
    expect(cards.body[0].taskCount).toBe(1);
    expect(cards.body[0].profit).toBe(500);

    const removedProject = await request(app).delete(`/projects/${project.body.id}`).set(auth(token));
    expect(removedProject.status).toBe(200);
  });

  test('финансовые категории, цели и операции сохраняют сумму', async () => {
    const kate = await insertUser('kate', 'user');
    const token = tokenFor(kate);

    const category = await request(app).post('/finance/categories').set(auth(token)).send({
      name: 'Еда',
      color: '#aabbcc',
      type: 'expense',
    });
    expect(category.status).toBe(200);
    expect(category.body.id).toEqual(expect.any(Number));

    const categories = await request(app).get('/finance/categories').set(auth(token));
    expect(categories.body.map((item) => item.name)).toContain('Еда');

    const renamed = await request(app).put(`/finance/categories/${category.body.id}`).set(auth(token)).send({
      name: 'Продукты',
      color: '#112233',
      type: 'expense',
    });
    expect(renamed.status).toBe(200);

    const missingCategory = await request(app).put('/finance/categories/999').set(auth(token)).send({
      name: 'Нет',
      color: '#000',
      type: 'expense',
    });
    expect(missingCategory.status).toBe(404);

    const goal = await request(app).post('/finance/goals').set(auth(token)).send({
      name: 'Накопить',
      amount: 1000,
      type: 'expense',
      category: 'Продукты',
    });
    expect(goal.status).toBe(200);
    expect(goal.body.amount).toBe(1000);

    const goals = await request(app).get('/finance/goals').set(auth(token));
    expect(goals.body).toHaveLength(1);
    expect(goals.body[0].category).toBe('Продукты');

    const updatedGoal = await request(app).put(`/finance/goals/${goal.body.id}`).set(auth(token)).send({
      name: 'Накопить больше',
      amount: 1500,
      type: 'expense',
      category: 'Продукты',
      completed: true,
    });
    expect(updatedGoal.status).toBe(200);

    const goalTasks = await request(app).get(`/finance/goals/${goal.body.id}/tasks`).set(auth(token));
    expect(goalTasks.status).toBe(200);
    expect(goalTasks.body.allCompleted).toBe(false);

    const missingGoal = await request(app).delete('/finance/goals/999').set(auth(token));
    expect(missingGoal.status).toBe(404);

    const removedGoal = await request(app).delete(`/finance/goals/${goal.body.id}`).set(auth(token));
    expect(removedGoal.status).toBe(200);

    const emptyOperation = await request(app).post('/finance/operations').set(auth(token)).send({ amount: 10 });
    expect(emptyOperation.status).toBe(400);

    const operation = await request(app).post('/finance/operations').set(auth(token)).send({
      amount: 320,
      type: 'expense',
      date: '2026-04-03',
      comment: 'Магазин',
      category: 'Продукты',
    });
    expect(operation.status).toBe(200);
    expect(operation.body.amount).toBe(-320);

    const operations = await request(app).get('/finance/operations').set(auth(token));
    expect(operations.body.some((item) => item.category === 'Продукты')).toBe(true);

    const updatedOperation = await request(app).put(`/finance/operations/${operation.body.id}`).set(auth(token)).send({
      amount: 400,
      type: 'expense',
      date: '2026-04-04',
      comment: 'Рынок',
      category: 'Продукты',
    });
    expect(updatedOperation.status).toBe(200);
    expect(updatedOperation.body.amount).toBe(-400);

    const missingOperation = await request(app).put('/finance/operations/999').set(auth(token)).send({
      amount: 1,
      type: 'expense',
      date: '2026-04-04',
      category: 'Продукты',
    });
    expect(missingOperation.status).toBe(404);

    const removedOperation = await request(app).delete(`/finance/operations/${operation.body.id}`).set(auth(token));
    expect(removedOperation.status).toBe(200);

    const removedMissing = await request(app).delete('/finance/operations/999').set(auth(token));
    expect(removedMissing.status).toBe(404);

    const removedCategory = await request(app).delete(`/finance/categories/${category.body.id}`).set(auth(token));
    expect(removedCategory.status).toBe(200);
  });

  test('помощник отдаёт сессии, историю и ответ с контекстом', async () => {
    const kate = await insertUser('kate', 'user');
    const token = tokenFor(kate);
    await query(
      'INSERT INTO ai_chat_sessions (user_id, title, project_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [kate.id, 'Диалог', null, '2026-04-01 10:00:00', '2026-04-01 10:00:00']
    );
    await query(
      'INSERT INTO ai_chat_messages (user_id, session_id, project_id, role, content, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [kate.id, 1, null, 'user', 'Сколько задач?', '2026-04-01 10:01:00']
    );

    const sessions = await request(app).get('/ai/assistant/sessions').set(auth(token));
    expect(sessions.status).toBe(200);
    expect(sessions.body.sessions[0].title).toBe('Диалог');

    const projectSessions = await request(app).get('/ai/assistant/sessions?projectId=4').set(auth(token));
    expect(projectSessions.status).toBe(200);
    expect(projectSessions.body.sessions).toEqual([]);

    const created = await request(app).post('/ai/assistant/sessions').set(auth(token)).send({ title: 'Новый', projectId: 4 });
    expect(created.status).toBe(201);
    expect(created.body.session.projectId).toBe(4);

    const history = await request(app).get('/ai/assistant/history?sessionId=1').set(auth(token));
    expect(history.status).toBe(200);
    expect(history.body.messages[0].content).toBe('Сколько задач?');

    const byProject = await request(app).get('/ai/assistant/history?projectId=4').set(auth(token));
    expect(byProject.status).toBe(200);

    const withoutKey = process.env.NEURO_API_KEY;
    delete process.env.NEURO_API_KEY;
    const unconfigured = await request(app).post('/ai/assistant').set(auth(token)).send({ message: 'Привет' });
    expect(unconfigured.status).toBe(500);
    process.env.NEURO_API_KEY = withoutKey;

    const answer = await request(app).post('/ai/assistant').set(auth(token)).send({
      message: 'Сколько задач на сегодня?',
      history: [{ role: 'user', content: 'Вчера' }, { role: 'system', content: 'скрыто' }],
      context: { tasks: 2 },
      projectId: 4,
    });
    expect(answer.status).toBe(200);
    expect(answer.body.answer).toBe('Короткий ответ');

    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 503,
      text: async () => JSON.stringify({ message: 'provider down' }),
    }));
    const provider = await request(app).post('/ai/assistant').set(auth(token)).send({ message: 'Проверь бюджет' });
    expect(provider.status).toBe(502);
    expect(provider.body.providerStatus).toBe(503);

    global.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({}),
    }));
    const empty = await request(app).post('/ai/assistant').set(auth(token)).send({ message: 'Пустой ответ' });
    expect(empty.status).toBe(502);
    expect(empty.body.message).toBe('Empty AI response');
  });
});
