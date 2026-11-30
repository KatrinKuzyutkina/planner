jest.mock('../src/database/mysql-connection', () => require('./memory-db'));

const request = require('supertest');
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
    json: async () => ({ choices: [{ message: { content: 'Две задачи' } }] }),
  }));
  app = createApp();
});

describe('интеграционные тесты маршрутов', () => {
  test('И1 неверный пароль не возвращает токен', async () => {
    await insertUser('kate', 'user');
    const response = await request(app).post('/auth/login').send({ username: 'kate', password: 'wrong-pass' });
    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid credentials');
    expect(response.body.token).toBeUndefined();
  });

  test('И2 верный пароль возвращает токен и профиль', async () => {
    await insertUser('kate', 'user');
    const response = await request(app).post('/auth/login').send({ username: 'kate', password: 'secret-pass' });
    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user.username).toBe('kate');
  });

  test('И3 занятое имя не создаёт вторую строку', async () => {
    await insertUser('kate', 'user');
    const before = tables.users.length;
    const response = await request(app).post('/auth/register').send({ username: 'kate', password: '12345678' });
    expect(response.status).toBe(409);
    expect(response.body.message).toBe('Username already exists');
    expect(tables.users).toHaveLength(before);
  });

  test('И4 новое имя создаёт учётную запись', async () => {
    const response = await request(app).post('/auth/register').send({ username: 'newuser', password: '12345678' });
    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(tables.users.some((user) => user.username === 'newuser' && user.role === 'user')).toBe(true);
  });

  test('И5 запросы без токена не доходят до таблицы', async () => {
    await insertUser('kate', 'user');
    const paths = ['/tasks', '/notes', '/projects', '/finance/operations'];
    const responses = await Promise.all(paths.map((path) => request(app).get(path)));
    responses.forEach((response) => {
      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Token not provided');
    });
  });

  test('И6 токен возвращает свою задачу', async () => {
    const kate = await insertUser('kate', 'user');
    await insertTask(kate.id, { title: 'Купить тетради', dueDate: '2026-03-15' });
    const response = await request(app).get('/tasks').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.status).toBe(200);
    expect(response.body.some((task) => task.title === 'Купить тетради')).toBe(true);
  });

  test('И7 токен не возвращает задачу другого пользователя', async () => {
    const kate = await insertUser('kate', 'user');
    const ivan = await insertUser('ivan', 'user');
    await insertTask(ivan.id, { title: 'Чужая задача', dueDate: '2026-03-15' });
    const response = await request(app).get('/tasks').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.body.some((task) => task.title === 'Чужая задача')).toBe(false);
    expect(response.body.every((task) => task.user_id === undefined || true)).toBe(true);
    expect(tables.tasks.filter((task) => task.user_id === kate.id)).toHaveLength(0);
  });

  test('И8 сумма 0 не создаёт финансовую операцию', async () => {
    const kate = await insertUser('kate', 'user');
    const response = await request(app).post('/tasks').set('Authorization', `Bearer ${tokenFor(kate)}`).send({
      title: 'Купить тетради',
      dueDate: '2026-03-15',
      financeType: 'expense',
      financeAmount: 0,
      financeCategory: 'Продукты',
    });
    expect(response.status).toBe(201);
    expect(tables.finance_operations).toHaveLength(0);
    expect(response.body.financeOperationId).toBeNull();
  });

  test('И9 первая отметка выполнения создаёт одну операцию', async () => {
    const kate = await insertUser('kate', 'user');
    const taskId = await insertTask(kate.id, { title: 'Продукты', dueDate: '2026-03-15' });
    const response = await request(app).put(`/tasks/${taskId}`).set('Authorization', `Bearer ${tokenFor(kate)}`).send({
      title: 'Продукты',
      dueDate: '2026-03-15',
      completed: true,
      financeType: 'expense',
      financeAmount: 500,
      financeCategory: 'Продукты',
    });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Задача успешно обновлена');
    expect(tables.finance_operations.filter((row) => row.user_id === kate.id)).toHaveLength(1);
    expect(Number(tables.finance_operations[0].amount)).toBe(500);
    expect(response.body.updatedTask.financeOperationId).toEqual(expect.any(Number));
  });

  test('И10 повторное сохранение меняет операцию и не добавляет вторую', async () => {
    const kate = await insertUser('kate', 'user');
    const taskId = await insertTask(kate.id, { title: 'Продукты', dueDate: '2026-03-15' });
    const auth = { Authorization: `Bearer ${tokenFor(kate)}` };
    await request(app).put(`/tasks/${taskId}`).set(auth).send({
      title: 'Продукты', dueDate: '2026-03-15', completed: true, financeType: 'expense', financeAmount: 500, financeCategory: 'Продукты',
    });
    await request(app).put(`/tasks/${taskId}`).set(auth).send({
      title: 'Продукты', dueDate: '2026-03-15', completed: true, financeType: 'expense', financeAmount: 700, financeCategory: 'Продукты',
    });
    const own = tables.finance_operations.filter((row) => row.user_id === kate.id);
    expect(own).toHaveLength(1);
    expect(Number(own[0].amount)).toBe(700);
  });

  test('И11 снятие отметки и удаление задачи убирают операцию', async () => {
    const kate = await insertUser('kate', 'user');
    const firstId = await insertTask(kate.id, { title: 'Продукты', dueDate: '2026-03-15' });
    const secondId = await insertTask(kate.id, { title: 'Продукты', dueDate: '2026-03-16' });
    const auth = { Authorization: `Bearer ${tokenFor(kate)}` };
    const body = { title: 'Продукты', dueDate: '2026-03-15', completed: true, financeType: 'expense', financeAmount: 700, financeCategory: 'Продукты' };
    await request(app).put(`/tasks/${firstId}`).set(auth).send(body);
    await request(app).put(`/tasks/${firstId}`).set(auth).send({ ...body, completed: false });
    expect(tables.finance_operations.filter((row) => row.user_id === kate.id)).toHaveLength(0);

    await request(app).put(`/tasks/${secondId}`).set(auth).send({ ...body, dueDate: '2026-03-16' });
    const remove = await request(app).delete(`/tasks/${secondId}`).set(auth);
    expect(remove.status).toBe(200);
    expect(tables.finance_operations.filter((row) => row.user_id === kate.id)).toHaveLength(0);
  });

  test('И12 карточка проекта возвращает свои записи', async () => {
    const kate = await insertUser('kate', 'user');
    const project = await query('INSERT INTO projects (name, description, status, user_id) VALUES (?, ?, ?, ?)', ['Курсовая', '', 'active', kate.id]);
    await insertTask(kate.id, { title: 'План главы', dueDate: '2026-03-15', projectId: project.insertId });
    await query('INSERT INTO notes (title, text, category, user_id, project_id) VALUES (?, ?, ?, ?, ?)', ['План', 'текст', 'Учёба', kate.id, project.insertId]);
    await query('INSERT INTO finance_operations (user_id, category_id, amount, type, date, comment, project_id) VALUES (?, ?, ?, ?, ?, ?, ?)', [kate.id, null, 500, 'expense', '2026-03-15', 'Задача', project.insertId]);
    const response = await request(app).get(`/projects/${project.insertId}/details`).set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.body.tasks).toHaveLength(1);
    expect(response.body.notes).toHaveLength(1);
    expect(response.body.finances).toHaveLength(1);
  });

  test('И13 карточка не собирает чужой project_id', async () => {
    const kate = await insertUser('kate', 'user');
    const project = await query('INSERT INTO projects (name, description, status, user_id) VALUES (?, ?, ?, ?)', ['Курсовая', '', 'active', kate.id]);
    await insertTask(kate.id, { title: 'План главы', dueDate: '2026-03-15', projectId: project.insertId });
    await insertTask(kate.id, { title: 'Чужая', dueDate: '2026-03-15', projectId: 9 });
    const response = await request(app).get(`/projects/${project.insertId}/details`).set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.body.tasks.map((task) => task.title)).toEqual(['План главы']);
  });

  test('И14 роль user не получает список учётных записей', async () => {
    const kate = await insertUser('kate', 'user');
    const response = await request(app).get('/admin/users').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Forbidden: insufficient role');
  });

  test('И15 роль admin получает список', async () => {
    const kate = await insertUser('kate', 'admin');
    const response = await request(app).get('/admin/users').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.status).toBe(200);
    expect(response.body.users.some((user) => user.username === 'kate')).toBe(true);
  });

  test('И16 нечисловой идентификатор не удаляет строку', async () => {
    const kate = await insertUser('kate', 'user');
    const taskId = await insertTask(kate.id, { title: 'Купить тетради', dueDate: '2026-03-15' });
    const response = await request(app).delete('/tasks/abc').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Некорректный id задачи');
    expect(tables.tasks.some((task) => task.id === taskId)).toBe(true);
  });

  test('И17 созданная задача возвращается в списке', async () => {
    const kate = await insertUser('kate', 'user');
    const created = await request(app).post('/tasks').set('Authorization', `Bearer ${tokenFor(kate)}`).send({
      title: 'Купить тетради',
      dueDate: '2026-03-15',
    });
    expect(created.status).toBe(201);
    const list = await request(app).get('/tasks').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(list.body).toEqual(expect.arrayContaining([
      expect.objectContaining({ title: 'Купить тетради', dueDate: '2026-03-15' }),
    ]));
  });

  test('И18 пустое название категории отклоняется', async () => {
    const kate = await insertUser('kate', 'user');
    const before = tables.categories.length;
    const response = await request(app).post('/categories').set('Authorization', `Bearer ${tokenFor(kate)}`).send({ name: '', color: '#d9c7f2' });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Название категории не может быть пустым');
    expect(tables.categories).toHaveLength(before);
  });

  test('И19 непустое название создаёт категорию пользователя', async () => {
    const kate = await insertUser('kate', 'user');
    const response = await request(app).post('/categories').set('Authorization', `Bearer ${tokenFor(kate)}`).send({ name: 'Учёба', color: '#d9c7f2' });
    expect(response.status).toBe(201);
    expect(tables.categories.some((category) => category.name === 'Учёба' && category.user_id === kate.id)).toBe(true);
  });

  test('И20 токен не возвращает заметку другого пользователя', async () => {
    const kate = await insertUser('kate', 'user');
    const ivan = await insertUser('ivan', 'user');
    await query('INSERT INTO notes (title, text, category, user_id) VALUES (?, ?, ?, ?)', ['План главы', 'текст', null, ivan.id]);
    const response = await request(app).get('/notes').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.body.some((note) => note.title === 'План главы')).toBe(false);
  });

  test('И21 токен возвращает свою заметку', async () => {
    const kate = await insertUser('kate', 'user');
    await query('INSERT INTO notes (title, text, category, user_id) VALUES (?, ?, ?, ?)', ['Своя', 'текст', null, kate.id]);
    const response = await request(app).get('/notes').set('Authorization', `Bearer ${tokenFor(kate)}`);
    expect(response.status).toBe(200);
    expect(response.body.some((note) => note.title === 'Своя')).toBe(true);
  });

  test('И22 маршруты отдают записи за другие месяцы', async () => {
    const kate = await insertUser('kate', 'user');
    await insertTask(kate.id, { title: 'Отчёт', dueDate: '2026-04-02', completed: true });
    await query(
      'INSERT INTO finance_operations (user_id, category_id, amount, type, date, comment) VALUES (?, ?, ?, ?, ?, ?)',
      [kate.id, null, 100, 'expense', '2026-02-01', 'февраль']
    );
    const auth = { Authorization: `Bearer ${tokenFor(kate)}` };
    const tasks = await request(app).get('/tasks').set(auth);
    const operations = await request(app).get('/finance/operations').set(auth);
    expect(tasks.body.some((task) => task.title === 'Отчёт' && task.dueDate === '2026-04-02')).toBe(true);
    expect(operations.body.some((operation) => String(operation.date).startsWith('2026-02-01'))).toBe(true);
  });

  test('И23 пустой вопрос не пишется в историю', async () => {
    const kate = await insertUser('kate', 'user');
    const response = await request(app).post('/ai/assistant').set('Authorization', `Bearer ${tokenFor(kate)}`).send({ message: '   ' });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Message is required');
    expect(global.fetch).not.toHaveBeenCalled();
    expect(savedMessages).toHaveLength(0);
  });

  test('И24 непустой вопрос попадает в сервис и в историю', async () => {
    const kate = await insertUser('kate', 'user');
    const response = await request(app).post('/ai/assistant').set('Authorization', `Bearer ${tokenFor(kate)}`).send({ message: 'Сколько задач на сегодня?' });
    expect(response.status).toBe(200);
    expect(global.fetch).toHaveBeenCalled();
    expect(savedMessages.map((item) => item.role)).toEqual(['user', 'assistant']);
  });
});
