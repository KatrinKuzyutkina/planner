CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  subscription_plan VARCHAR(64) NOT NULL DEFAULT 'free',
  subscription_status ENUM('inactive','active') NOT NULL DEFAULT 'inactive',
  subscription_started_at DATETIME NULL,
  subscription_expires_at DATETIME NULL,
  chat_id BIGINT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  color VARCHAR(32) DEFAULT '#d9c7f2',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_category (user_id, name),
  CONSTRAINT fk_categories_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS note_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  color VARCHAR(32) DEFAULT '#d9c7f2',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_note_category (user_id, name),
  CONSTRAINT fk_note_categories_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NULL,
  text LONGTEXT,
  category VARCHAR(255) NULL,
  user_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_notes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  backgroundColor VARCHAR(32) DEFAULT '#ffffff',
  productivityBarColor VARCHAR(32) NULL,
  monthlyBudget DECIMAL(12,2) DEFAULT 40000,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_settings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  due_date DATE NOT NULL,
  start_time TIME NULL,
  end_time TIME NULL,
  category VARCHAR(255) NULL,
  completed TINYINT(1) NOT NULL DEFAULT 0,
  notified TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tasks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_tasks_user_due (user_id, due_date)
);

CREATE TABLE IF NOT EXISTS finance_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  color VARCHAR(7) DEFAULT '#d9c7f2',
  type ENUM('income', 'expense') NOT NULL DEFAULT 'expense',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_finance_category (user_id, name)
);

CREATE TABLE IF NOT EXISTS finance_operations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  category_id INT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  type ENUM('income', 'expense') NOT NULL DEFAULT 'expense',
  date DATE NOT NULL,
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES finance_categories(id) ON DELETE SET NULL,
  INDEX idx_user_date (user_id, date)
);

CREATE TABLE IF NOT EXISTS finance_goals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  type ENUM('income', 'expense') NOT NULL DEFAULT 'expense',
  category_id INT NULL,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES finance_categories(id) ON DELETE SET NULL,
  INDEX idx_finance_goals_user_id (user_id),
  INDEX idx_finance_goals_completed (completed)
);

CREATE TABLE IF NOT EXISTS projects (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status ENUM('active', 'completed', 'archived') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_projects_user_id (user_id),
  INDEX idx_projects_status (user_id, status)
);

CREATE TABLE IF NOT EXISTS subscription_purchases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  username_snapshot VARCHAR(255) NOT NULL,
  plan_id VARCHAR(64) NOT NULL,
  plan_title VARCHAR(255) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency VARCHAR(16) NOT NULL DEFAULT 'RUB',
  duration_days INT NOT NULL,
  subscription_expires_at DATETIME NOT NULL,
  purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_subscription_purchases_user_time (user_id, purchased_at),
  INDEX idx_subscription_purchases_time (purchased_at)
);

CREATE TABLE IF NOT EXISTS ai_chat_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  project_id INT NULL,
  title VARCHAR(255) NOT NULL DEFAULT 'New chat',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_ai_sessions_user_project_updated (user_id, project_id, updated_at)
);

CREATE TABLE IF NOT EXISTS ai_chat_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  project_id INT NULL,
  session_id INT NULL,
  role ENUM('user', 'assistant') NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ai_chat_user_project_time (user_id, project_id, created_at),
  INDEX idx_ai_chat_session_time (session_id, created_at)
);

DROP PROCEDURE IF EXISTS ensure_optional_schema;
DELIMITER $$
CREATE PROCEDURE ensure_optional_schema()
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notes' AND COLUMN_NAME = 'project_id'
  ) THEN
    ALTER TABLE notes ADD COLUMN project_id INT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notes' AND INDEX_NAME = 'idx_notes_project_id'
  ) THEN
    ALTER TABLE notes ADD INDEX idx_notes_project_id (user_id, project_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notes' AND CONSTRAINT_NAME = 'fk_notes_project'
  ) THEN
    ALTER TABLE notes
      ADD CONSTRAINT fk_notes_project
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'finance_operations' AND COLUMN_NAME = 'project_id'
  ) THEN
    ALTER TABLE finance_operations ADD COLUMN project_id INT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'finance_operations' AND INDEX_NAME = 'idx_finance_project_id'
  ) THEN
    ALTER TABLE finance_operations ADD INDEX idx_finance_project_id (user_id, project_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'finance_operations' AND CONSTRAINT_NAME = 'fk_finance_operations_project'
  ) THEN
    ALTER TABLE finance_operations
      ADD CONSTRAINT fk_finance_operations_project
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND COLUMN_NAME = 'project_id'
  ) THEN
    ALTER TABLE tasks ADD COLUMN project_id INT NULL COMMENT 'ID проекта, к которому относится задача';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND COLUMN_NAME = 'finance_goal_id'
  ) THEN
    ALTER TABLE tasks ADD COLUMN finance_goal_id INT NULL COMMENT 'ID финансовой цели, если задача привязана к цели';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND COLUMN_NAME = 'finance_type'
  ) THEN
    ALTER TABLE tasks ADD COLUMN finance_type ENUM('income', 'expense') NULL COMMENT 'Тип финансовой операции: доход или расход';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND COLUMN_NAME = 'finance_amount'
  ) THEN
    ALTER TABLE tasks ADD COLUMN finance_amount DECIMAL(12, 2) NULL COMMENT 'Сумма для финансовой операции';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND COLUMN_NAME = 'finance_category'
  ) THEN
    ALTER TABLE tasks ADD COLUMN finance_category VARCHAR(255) NULL COMMENT 'Категория финансовой операции';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND COLUMN_NAME = 'finance_operation_id'
  ) THEN
    ALTER TABLE tasks ADD COLUMN finance_operation_id INT NULL COMMENT 'ID финансовой операции в finance_operations';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND COLUMN_NAME = 'note_id'
  ) THEN
    ALTER TABLE tasks ADD COLUMN note_id INT NULL COMMENT 'ID привязанной заметки';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND INDEX_NAME = 'idx_project_id'
  ) THEN
    ALTER TABLE tasks ADD INDEX idx_project_id (user_id, project_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND INDEX_NAME = 'idx_finance_goal'
  ) THEN
    ALTER TABLE tasks ADD INDEX idx_finance_goal (finance_goal_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND INDEX_NAME = 'idx_finance_type'
  ) THEN
    ALTER TABLE tasks ADD INDEX idx_finance_type (user_id, finance_type, completed);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND INDEX_NAME = 'idx_note_id'
  ) THEN
    ALTER TABLE tasks ADD INDEX idx_note_id (user_id, note_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND INDEX_NAME = 'unique_task_finance_op'
  ) THEN
    ALTER TABLE tasks ADD UNIQUE KEY unique_task_finance_op (finance_operation_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND CONSTRAINT_NAME = 'fk_tasks_project'
  ) THEN
    ALTER TABLE tasks
      ADD CONSTRAINT fk_tasks_project
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND CONSTRAINT_NAME = 'fk_tasks_finance_goal'
  ) THEN
    ALTER TABLE tasks
      ADD CONSTRAINT fk_tasks_finance_goal
      FOREIGN KEY (finance_goal_id) REFERENCES finance_goals(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tasks' AND CONSTRAINT_NAME = 'fk_tasks_note'
  ) THEN
    ALTER TABLE tasks
      ADD CONSTRAINT fk_tasks_note
      FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE SET NULL;
  END IF;
END$$
DELIMITER ;

CALL ensure_optional_schema();
DROP PROCEDURE IF EXISTS ensure_optional_schema;
