jest.mock('../src/database/mysql-connection', () => require('./memory-db'));

const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../src/config/env');
const { sanitizeRole } = require('../src/auth/jwt-token');
const { authenticateToken } = require('../src/auth/authenticate-token.middleware');
const { taskBodyToDbFields } = require('../src/database/mappers/task-row-mapper');
const { getPlanById } = require('../src/services/subscriptionService');
const { reset, db } = require('./memory-db');

function callMiddleware(req) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        resolve({ res, nextCalled: false });
        return this;
      },
    };
    authenticateToken(req, res, () => resolve({ res, nextCalled: true, user: req.user }));
  });
}

beforeEach(() => {
  reset();
});

describe('блочные тесты сервера', () => {
  test('Б1 роль администратора сохраняется', () => {
    expect(sanitizeRole(' Admin ')).toBe('admin');
  });

  test('Б2 пустая роль заменяется на user', () => {
    expect(sanitizeRole('')).toBe('user');
  });

  test('Б3 неизвестная роль заменяется на user', () => {
    expect(sanitizeRole('manager')).toBe('user');
    expect(sanitizeRole('manager')).not.toBe('manager');
  });

  test('Б4 заполненные поля задачи переносятся без подмены', () => {
    const fields = taskBodyToDbFields({
      title: 'Купить тетради',
      dueDate: '2026-03-15',
      startTime: '09:00',
      endTime: '10:30',
      category: 'Учёба',
      financeType: 'expense',
      financeAmount: 500,
      financeCategory: 'Продукты',
      projectId: 3,
    });
    expect(fields.dbStart).toBe('09:00');
    expect(fields.dbEnd).toBe('10:30');
    expect(fields.dbCategory).toBe('Учёба');
    expect(fields.dbFinanceType).toBe('expense');
    expect(fields.dbFinanceAmount).toBe(500);
    expect(fields.dbProjectId).toBe(3);
  });

  test('Б5 пустое время заменяется на 00:00:00', () => {
    const fields = taskBodyToDbFields({
      title: 'Купить тетради',
      dueDate: '2026-03-15',
      startTime: '',
      endTime: '',
    });
    expect(fields.dbStart).toBe('00:00:00');
    expect(fields.dbEnd).toBe('00:00:00');
  });

  test('Б6 неположительная сумма не сохраняется', () => {
    expect(taskBodyToDbFields({ financeType: 'expense', financeAmount: 0, financeCategory: 'Продукты' }).dbFinanceAmount).toBeNull();
    expect(taskBodyToDbFields({ financeType: 'expense', financeAmount: -15, financeCategory: 'Продукты' }).dbFinanceAmount).toBeNull();
  });

  test('Б7 пустая категория не сохраняется текстом', () => {
    expect(taskBodyToDbFields({ category: '' }).dbCategory).toBeNull();
  });

  test('Б8 известные тарифы возвращают свою цену и срок', () => {
    expect(getPlanById(' Pro ')).toMatchObject({ price: 499, durationDays: 30 });
    expect(getPlanById('team')).toMatchObject({ price: 1290, durationDays: 90 });
  });

  test('Б9 неизвестный тариф не возвращает чужой план', () => {
    expect(getPlanById('premium')).toBeNull();
  });

  test('Б10 верный токен существующего пользователя пропускает запрос', async () => {
    await new Promise((resolve, reject) => {
      db.query(
        'INSERT INTO users (username, password, role, subscription_plan, subscription_status, subscription_started_at, subscription_expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ['kate', 'hash', 'user', 'free', 'inactive', null, null],
        (error) => (error ? reject(error) : resolve())
      );
    });
    const token = jwt.sign({ id: 1, username: 'kate', role: 'user' }, JWT_SECRET);
    const result = await callMiddleware({ headers: { authorization: `Bearer ${token}` } });
    expect(result.nextCalled).toBe(true);
    expect(result.user).toMatchObject({ id: 1, username: 'kate', role: 'user' });
  });

  test('Б11 запрос без токена получает 401', async () => {
    const result = await callMiddleware({ headers: {} });
    expect(result.res.statusCode).toBe(401);
    expect(result.res.body.message).toBe('Token not provided');
  });

  test('Б12 поддельный токен получает 401', async () => {
    const result = await callMiddleware({ headers: { authorization: 'Bearer not-a-valid-token' } });
    expect(result.res.statusCode).toBe(401);
    expect(result.res.body.message).toBe('Invalid token');
  });

  test('Б13 токен отсутствующего пользователя получает 401', async () => {
    const token = jwt.sign({ id: 4, username: 'ghost', role: 'user' }, JWT_SECRET);
    const result = await callMiddleware({ headers: { authorization: `Bearer ${token}` } });
    expect(result.res.statusCode).toBe(401);
    expect(result.res.body.message).toBe('User not found');
  });
});
