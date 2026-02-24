-- SQL скрипт для добавления функции Проектов

-- Создать таблицу проектов
CREATE TABLE IF NOT EXISTS projects (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status ENUM('active', 'completed', 'archived') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_status (user_id, status)
);

-- Добавить колонку project_id в таблицу tasks
ALTER TABLE tasks
  ADD COLUMN project_id INT NULL COMMENT 'ID проекта, к которому относится задача',
  ADD FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  ADD INDEX idx_project_id (user_id, project_id);

-- Добавить колонку project_id в таблицу notes (если её нет)
ALTER TABLE notes
  ADD COLUMN project_id INT NULL COMMENT 'ID проекта, к которому относится заметка',
  ADD FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  ADD INDEX idx_notes_project_id (user_id, project_id);

-- Добавить колонку project_id в таблицу finance_operations (если её нет)
ALTER TABLE finance_operations
  ADD COLUMN project_id INT NULL COMMENT 'ID проекта, к которому относится финансовая операция',
  ADD FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  ADD INDEX idx_finance_project_id (user_id, project_id);
