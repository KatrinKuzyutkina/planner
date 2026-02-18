-- SQL скрипт для создания таблиц финансов
-- Выполните эти команды в вашей базе данных MySQL (task_planner)

-- 1. Таблица категорий финансов
CREATE TABLE IF NOT EXISTS finance_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  color VARCHAR(7) DEFAULT '#d9c7f2',
  type ENUM('income', 'expense') NOT NULL DEFAULT 'expense',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_category (user_id, name)
);

-- 2. Таблица финансовых операций
CREATE TABLE IF NOT EXISTS finance_operations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  category_id INT,
  amount DECIMAL(12, 2) NOT NULL,
  type ENUM('income', 'expense') NOT NULL DEFAULT 'expense',
  date DATE NOT NULL,
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES finance_categories(id) ON DELETE SET NULL,
  INDEX idx_user_date (user_id, date)
);

-- Добавьте начальные категории для каждого пользователя (опционально)
-- Закомментируйте если не нужны или отредактируйте под себя
-- INSERT INTO finance_categories (user_id, name, color, type) VALUES 
-- (1, 'Продукты', '#a7ffeb', 'expense'),
-- (1, 'Транспорт', '#cbf0f8', 'expense'),
-- (1, 'Развлечения', '#fdcfe8', 'expense'),
-- (1, 'Зарплата', '#ccff90', 'income'),
-- (1, 'Бонусы', '#fff475', 'income');
