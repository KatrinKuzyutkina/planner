jest.mock('../src/database/mysql-connection', () => require('./memory-db'));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../src/config/env');
const { reset, tables } = require('./memory-db');
const { createApp, savedMessages } = require('./create-app');
const { query, insertUser, tokenFor, insertTask } = require('./helpers');

let app;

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

describe('специальные тесты', () => {
  test('С11 запрос без токена не возвращает задачи', async () => {
    const kate = await insertUser('kate', 'user');
    await insertTask(kate.id, { title: 'Купить тетради', dueDate: '2026-03-15' });
    const response = await request(app).get('/tasks');
    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Token not provided');
  });

  test('С14 верный токен возвращает свои задачи', async () => {
    const kate = await insertUser('kate', 'user');
    await insertTask(kate.id, { title: 'Купить тетради', dueDate: '2026-03-15' });
    const response = await request(app).get('/tasks').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.status).toBe(200);
    expect(response.body.some((task) => task.title === 'Купить тетради')).toBe(true);
  });

  test('С12 строка вместо токена не принимается', async () => {
    const kate = await insertUser('kate', 'user');
    await insertTask(kate.id, { title: 'Купить тетради', dueDate: '2026-03-15' });
    const response = await request(app).get('/tasks').set('Authorization', 'Bearer not-a-valid-token');
    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid token');
  });

  test('С13 токен отсутствующего пользователя не открывает данные', async () => {
    const token = jwt.sign({ id: 4, username: 'ghost', role: 'user' }, JWT_SECRET);
    const response = await request(app).get('/tasks').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(401);
    expect(response.body.message).toBe('User not found');
  });

  test('С1 роль admin в токене не открывает список, если в базе роль user', async () => {
    const kate = await insertUser('kate', 'user');
    const token = jwt.sign({ id: kate.id, username: 'kate', role: 'admin' }, JWT_SECRET);
    const response = await request(app).get('/admin/users').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Forbidden: insufficient role');
  });

  test('С15 роль admin в базе открывает список, даже если в токене user', async () => {
    const kate = await insertUser('kate', 'admin');
    const token = jwt.sign({ id: kate.id, username: 'kate', role: 'user' }, JWT_SECRET);
    const response = await request(app).get('/admin/users').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.users.some((user) => user.username === 'kate')).toBe(true);
  });

  test('С4 вход без пароля не выдаёт токен', async () => {
    await insertUser('kate', 'user');
    const response = await request(app).post('/auth/login').send({ username: 'kate' });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Username and password are required');
    expect(response.body.token).toBeUndefined();
  });

  test('С16 пароль, совпадающий с хешем, выдаёт токен', async () => {
    await insertUser('kate', 'user');
    const response = await request(app).post('/auth/login').send({ username: 'kate', password: 'secret-pass' });
    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user.username).toBe('kate');
  });

  test('С2 чужая задача не удаляется', async () => {
    const kate = await insertUser('kate', 'user');
    const ivan = await insertUser('ivan', 'user');
    tables.tasks.push({ id: 15, title: 'Чужая', due_date: '2026-03-15', user_id: ivan.id, finance_operation_id: null });
    const response = await request(app).delete('/tasks/15').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Задача не найдена');
    expect(tables.tasks.some((task) => task.id === 15)).toBe(true);
  });

  test('С17 своя задача удаляется', async () => {
    const kate = await insertUser('kate', 'user');
    tables.tasks.push({
      id: 8,
      title: 'Купить тетради',
      due_date: '2026-03-15',
      user_id: kate.id,
      finance_operation_id: null,
    });
    const response = await request(app).delete('/tasks/8').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Задача успешно удалена');
    expect(tables.tasks.some((task) => task.id === 8)).toBe(false);
  });

  test('С3 user_id из тела не переписывает владельца', async () => {
    const kate = await insertUser('kate', 'user');
    await insertUser('ivan', 'user');
    const response = await request(app).post('/tasks').set('Authorization', `Bearer ${tokenFor(kate)}`).send({
      title: 'Купить тетради',
      dueDate: '2026-03-15',
      user_id: 2,
    });
    expect(response.status).toBe(201);
    expect(tables.tasks.some((task) => task.title === 'Купить тетради' && task.user_id === kate.id)).toBe(true);
    expect(tables.tasks.some((task) => task.user_id === 2 && task.title === 'Купить тетради')).toBe(false);
  });

  test('С7 чужая операция не меняет сумму', async () => {
    const kate = await insertUser('kate', 'user');
    const ivan = await insertUser('ivan', 'user');
    tables.finance_operations.push({ id: 30, user_id: ivan.id, amount: 100, type: 'expense', date: '2026-03-01', comment: '', category_id: null });
    const response = await request(app).put('/finance/operations/30').set('Authorization', `Bearer ${tokenFor(kate)}`).send({
      amount: 999, type: 'expense', date: '2026-03-01', comment: '', category: 'Продукты',
    });
    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Операция не найдена');
    expect(tables.finance_operations.find((row) => row.id === 30).amount).toBe(100);
  });

  test('С18 своя операция меняет сумму', async () => {
    const kate = await insertUser('kate', 'user');
    tables.finance_operations.push({ id: 31, user_id: kate.id, amount: 100, type: 'expense', date: '2026-03-01', comment: '', category_id: null });
    const response = await request(app).put('/finance/operations/31').set('Authorization', `Bearer ${tokenFor(kate)}`).send({
      amount: 250, type: 'expense', date: '2026-03-01', comment: '', category: 'Продукты',
    });
    expect(response.status).toBe(200);
    expect(Number(tables.finance_operations.find((row) => row.id === 31).amount)).toBe(250);
  });

  test('С8 чужой проект не удаляется', async () => {
    const kate = await insertUser('kate', 'user');
    const ivan = await insertUser('ivan', 'user');
    tables.projects.push({ id: 9, name: 'Чужой', description: '', status: 'active', user_id: ivan.id });
    const response = await request(app).delete('/projects/9').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Проект не найден');
    expect(tables.projects.some((project) => project.id === 9)).toBe(true);
  });

  test('С19 свой проект удаляется', async () => {
    const kate = await insertUser('kate', 'user');
    tables.projects.push({ id: 3, name: 'Курсовая', description: '', status: 'active', user_id: kate.id });
    const response = await request(app).delete('/projects/3').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Проект удалён');
    expect(tables.projects.some((project) => project.id === 3)).toBe(false);
  });

  test('С5 название в другом регистре не создаёт вторую категорию', async () => {
    const kate = await insertUser('kate', 'user');
    await query('INSERT INTO categories (name, color, user_id) VALUES (?, ?, ?)', ['Учёба', '#d9c7f2', kate.id]);
    const response = await request(app).post('/categories').set('Authorization', `Bearer ${tokenFor(kate)}`).send({ name: 'учёба' });
    expect(response.status).toBe(409);
    expect(response.body.message).toBe('Категория с таким названием уже существует');
    expect(tables.categories.filter((category) => category.user_id === kate.id)).toHaveLength(1);
  });

  test('С20 другое название создаёт категорию', async () => {
    const kate = await insertUser('kate', 'user');
    await query('INSERT INTO categories (name, color, user_id) VALUES (?, ?, ?)', ['Учёба', '#d9c7f2', kate.id]);
    const response = await request(app).post('/categories').set('Authorization', `Bearer ${tokenFor(kate)}`).send({ name: 'Работа', color: '#d9c7f2' });
    expect(response.status).toBe(201);
    expect(tables.categories.some((category) => category.name === 'Работа' && category.user_id === kate.id)).toBe(true);
  });

  test('С6 пустая категория заметок не создаётся', async () => {
    const kate = await insertUser('kate', 'user');
    const response = await request(app).post('/note-categories').set('Authorization', `Bearer ${tokenFor(kate)}`).send({ name: '' });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Название категории не может быть пустым');
    expect(tables.note_categories).toHaveLength(0);
  });

  test('С21 непустое название создаёт категорию заметок', async () => {
    const kate = await insertUser('kate', 'user');
    const response = await request(app).post('/note-categories').set('Authorization', `Bearer ${tokenFor(kate)}`).send({ name: 'Учёба', color: '#d9c7f2' });
    expect(response.status).toBe(201);
    expect(tables.note_categories.some((category) => category.name === 'Учёба')).toBe(true);
  });

  test('С10 вопрос длиннее 2000 символов не сохраняется', async () => {
    const kate = await insertUser('kate', 'user');
    const response = await request(app).post('/ai/assistant').set('Authorization', `Bearer ${tokenFor(kate)}`).send({ message: 'а'.repeat(2001) });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Message is too long');
    expect(global.fetch).not.toHaveBeenCalled();
    expect(savedMessages).toHaveLength(0);
  });

  test('С22 вопрос длиной 2000 символов принимается', async () => {
    const kate = await insertUser('kate', 'user');
    const response = await request(app).post('/ai/assistant').set('Authorization', `Bearer ${tokenFor(kate)}`).send({ message: 'а'.repeat(2000) });
    expect(response.status).toBe(200);
    expect(global.fetch).toHaveBeenCalled();
    expect(savedMessages).toHaveLength(2);
  });
});
