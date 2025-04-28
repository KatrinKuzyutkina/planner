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
  queueLimit: 0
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
const DEADLINE_MINUTES_BEFORE = 30; // За сколько минут до дедлайна напоминать
cron.schedule('* * * * *', async () => {
  console.log('cron.schedule сработал!');
  const now = new Date(); // Текущее локальное время
  const soon = new Date(now.getTime() + DEADLINE_MINUTES_BEFORE * 60 * 1000); // "Скоро" (текущее время + DEADLINE_MINUTES_BEFORE)

  try {
    // Получаем все невыполненные задачи, у которых есть end_time и due_date, и есть chat_id
    const [tasks] = await db.query(
      `SELECT t.id, t.title, t.due_date, t.end_time, u.chat_id
       FROM tasks t
       JOIN users u ON t.user_id = u.id
       WHERE t.completed = 0 AND t.due_date IS NOT NULL AND t.end_time IS NOT NULL AND u.chat_id IS NOT NULL`
    );

    for (const task of tasks) {
      // Берём только дату из due_date как строку (например, '2025-04-21')
      const dateOnly = typeof task.due_date === 'string'
        ? task.due_date.slice(0, 10)
        : task.due_date.toISOString().slice(0, 10);

      // Формируем дедлайн с end_time и смещением временного пояса
      const deadlineStr = `${dateOnly}T${task.end_time}`;
      const deadlineUTC = new Date(deadlineStr + 'Z'); // Добавляем 'Z' для UTC
      const deadlineLocal = new Date(deadlineUTC.getTime() - (now.getTimezoneOffset() * 60 * 1000)); // Преобразуем в локальное время

      // Проверяем, что задача относится к текущему дню
      const todayStart = new Date(now);
      todayStart.setHours(0, 0, 0, 0); // Начало текущего дня
      const todayEnd = new Date(todayStart);
      todayEnd.setDate(todayStart.getDate() + 1); // Конец текущего дня

      console.log('Проверка задачи:', task, 'deadlineLocal:', deadlineLocal, 'now:', now, 'soon:', soon);

      if (
        !isNaN(deadlineLocal) && // Проверяем, что дата корректна
        deadlineLocal >= todayStart && // Задача должна быть сегодня
        deadlineLocal < todayEnd && // И не позже конца текущего дня
        deadlineLocal > now && // Дедлайн должен быть в будущем
        deadlineLocal <= soon // Но не позже "скоро" (DEADLINE_MINUTES_BEFORE)
      ) {
        console.log('Отправляем уведомление по задаче:', task.title);
        bot.sendMessage(
          task.chat_id,
          `⏰ Напоминание! Задача "${task.title}" заканчивается в ${task.end_time}`
        );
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