const TelegramBot = require('node-telegram-bot-api');
const { Client } = require('pg');
const cron = require('node-cron');
const jwt = require('jsonwebtoken');
require('dotenv').config();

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
// === 1. Обрабатываем /start. Если в /start передан токен — связываем chat_id с пользователем ===
bot.onText(/\/start(?:\s+(\S+))?/, async (msg, match) => {
  const chatId = msg.chat.id;
  const username = msg.from.username || msg.from.first_name || '';
  const startParam = match && match[1] ? match[1] : null;
  try {
    if (startParam) {
      const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
      try {
        const payload = jwt.verify(startParam, JWT_SECRET);
        const userId = payload.id;
        // Обновляем существующего пользователя, устанавливая chat_id
        await db.query('UPDATE users SET chat_id = ? WHERE id = ?', [chatId, userId]);
        bot.sendMessage(chatId, 'Успешно подключено — вы будете получать уведомления.');
        return;
      } catch (err) {
        // Если не валидный токен — просто проинформируем
        bot.sendMessage(chatId, 'Невалидный токен подключения. Пожалуйста, запросите новую ссылку в приложении.');
        return;
      }
    }

    // Без параметра — стандартное поведение: если нет записи с таким chat_id, добавим пользователя с username
    const [rows] = await db.query('SELECT id FROM users WHERE chat_id = ?', [chatId]);
    if (rows.length === 0) {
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
const DEADLINE_MINUTES_BEFORE = 30;

cron.schedule('* * * * *', async () => {
  console.log('cron.schedule сработал!');
  const now = new Date();
  const soon = new Date(now.getTime() + DEADLINE_MINUTES_BEFORE * 60 * 1000);

  try {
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

        await db.query('UPDATE tasks SET notified = 1 WHERE id = ?', [task.id]);
      }
    }
  } catch (err) {
    console.error('Ошибка при отправке напоминаний о дедлайне:', err.message);
  }
});

console.log('Telegram bot (MySQL) started!');