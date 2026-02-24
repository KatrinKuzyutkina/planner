-- SQL скрипт для добавления финансовых целей

-- Создать таблицу финансовых целей
CREATE TABLE IF NOT EXISTS finance_goals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL COMMENT 'Название цели, например "Купить ноутбук"',
  amount DECIMAL(12, 2) NOT NULL COMMENT 'Целевая сумма',
  type ENUM('income', 'expense') NOT NULL DEFAULT 'expense' COMMENT 'Тип цели',
  category_id INT COMMENT 'ID категории финансов',
  completed BOOLEAN DEFAULT FALSE COMMENT 'Цель завершена',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES finance_categories(id) ON DELETE SET NULL,
  INDEX idx_user_id (user_id),
  INDEX idx_completed (completed)
);

-- Обновить таблицу tasks - добавить связь с финансовой целью
ALTER TABLE tasks
ADD COLUMN finance_goal_id INT NULL COMMENT 'ID финансовой цели, если задача привязана к цели',
ADD FOREIGN KEY (finance_goal_id) REFERENCES finance_goals(id) ON DELETE SET NULL,
ADD INDEX idx_finance_goal (finance_goal_id);
