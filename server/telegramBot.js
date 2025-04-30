const TelegramBot = require('node-telegram-bot-api');
const { Client } = require('pg');
const cron = require('node-cron');

// === Настройки подключения (оставьте свои значения) ===
const token = '8069649873:AAHTT7kPfFsD4LS29LQ60T-eVx5VcnXUnt0';
const bot = new TelegramBot(token, { polling: true });

const mysql = require('mysql2/promise');

const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  database: 'task_planner',
  password: 'zie8Ri3u',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true 
});


console.log('Перед запуском cron.schedule');
// === 1. Сохраняем chat_id пользователя при /start ===
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const username = msg.from.username || msg.from.first_name || '';
  try {
    // Проверяем, есть ли пользователь с таким chat_id
    const [rows] = await db.query('SELECT id FROM users WHERE chat_id = ?', [chatId]);
    if (rows.length === 0) {
      // Добавляем пользователя, если его не было
      await db.query(
        `INSERT INTO users (username, chat_id) VALUES (?, ?)`,
        [username, chatId]
      );
      bot.sendMessage(chatId, 'Привет! Теперь ты будешь получать уведомления о задачах.');
    } else {
      bot.sendMessage(chatId, 'Ты уже подписан на уведомления!');
    }
  } catch (err) {
    bot.sendMessage(chatId, 'Ошибка при сохранении chat_id: ' + err.message);
  }
});

// === 2. Напоминания о дедлайнах (за X минут до конца задачи) ===
// === 2. Напоминания о дедлайнах (за X минут до конца задачи) ===
const DEADLINE_MINUTES_BEFORE = 30;

cron.schedule('* * * * *', async () => {
  console.log('cron.schedule сработал!');
  const now = new Date();
  const soon = new Date(now.getTime() + DEADLINE_MINUTES_BEFORE * 60 * 1000);

  try {
    // Получаем задачи, для которых ещё не было отправлено уведомление
    const [tasks] = await db.query(`
      SELECT t.id, t.title, t.due_date, t.end_time, u.chat_id
      FROM tasks t
      JOIN users u ON t.user_id = u.id
      WHERE t.completed = 0 
        AND t.due_date IS NOT NULL 
        AND t.end_time IS NOT NULL 
        AND u.chat_id IS NOT NULL
        AND t.notified = 0
    `);

    for (const task of tasks) {
      const deadlineLocal = new Date(`${task.due_date}T${task.end_time}`);

      // Проверяем, что задача сегодня и её дедлайн в пределах [now, soon]
      const todayStart = new Date(now);
      todayStart.setHours(0, 0, 0, 0);

      const todayEnd = new Date(todayStart);
      todayEnd.setDate(todayStart.getDate() + 1);

      console.log('Проверка задачи:', task, 'deadlineLocal:', deadlineLocal, 'now:', now, 'soon:', soon);

      if (
        !isNaN(deadlineLocal) &&
        deadlineLocal >= todayStart &&
        deadlineLocal < todayEnd &&
        deadlineLocal > now &&
        deadlineLocal <= soon
      ) {
        console.log('Отправляем уведомление по задаче:', task.title);
        const timeFormatted = task.end_time.toString().split(':').slice(0, 2).join(':');
        bot.sendMessage(
          task.chat_id,
          `⏰ Напоминание! Задача "${task.title}" заканчивается в ${timeFormatted}`
        );


        // Помечаем задачу как уведомлённую
        await db.query('UPDATE tasks SET notified = 1 WHERE id = ?', [task.id]);
      }
    }
  } catch (err) {
    console.error('Ошибка при отправке напоминаний о дедлайне:', err.message);
  }
});


// === 3. Напоминания о бездействии (раз в день) ===
cron.schedule('0 10 * * *', async () => {
  try {
    // Пользователь получит напоминание, если у него нет незавершённых задач
    // или если последняя активность по задаче была более 3 дней назад
    const [users] = await db.query(`
      SELECT u.chat_id
      FROM users u
      LEFT JOIN tasks t ON u.id = t.user_id AND t.completed = 0
      WHERE t.id IS NULL OR t.updated_at < NOW() - INTERVAL 3 DAY
    `);
    for (const user of users) {
      if (user.chat_id) {
        bot.sendMessage(
          user.chat_id,
          '🤔 Вы не забыли про свои дела? Самое время выполнить задачу!'
        );
      }
    }
  } catch (err) {
    console.error('Ошибка при отправке уведомлений о бездействии:', err.message);
  }
});

console.log('Telegram bot (MySQL) started!');