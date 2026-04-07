require('dotenv').config();

const PORT = Number(process.env.PORT || 3001);

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'zie8Ri3u',
  database: process.env.DB_NAME || 'task_planner',
  dateStrings: true,
};

module.exports = {
  PORT,
  DB_CONFIG,
  JWT_SECRET: process.env.JWT_SECRET || 'dev_secret_change_me',
  NEURO_API_BASE_URL: process.env.NEURO_API_BASE_URL || '',
  NEURO_CHAT_PATH: process.env.NEURO_CHAT_PATH || '/chat/completions',
  NEURO_MODEL: process.env.NEURO_MODEL || 'gpt-4o-mini',
  NEURO_REQUEST_FORMAT: process.env.NEURO_REQUEST_FORMAT || 'openai',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
};
