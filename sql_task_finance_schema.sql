-- SQL скрипт для добавления финансовой интеграции в таблицу задач

-- Добавить колонки в таблицу tasks для связи с финансами
ALTER TABLE tasks
ADD COLUMN finance_type ENUM('income', 'expense') NULL COMMENT 'Тип финансовой операции: доход или расход',
ADD COLUMN finance_amount DECIMAL(12, 2) NULL COMMENT 'Сумма для финансовой операции',
ADD COLUMN finance_category VARCHAR(255) NULL COMMENT 'Категория финансовой операции',
ADD COLUMN finance_operation_id INT NULL COMMENT 'ID финансовой операции в finance_operations',
ADD UNIQUE KEY unique_task_finance_op (finance_operation_id);

-- Добавить индекс для быстрого поиска задач с финансовыми операциями
ALTER TABLE tasks
ADD INDEX idx_finance_type (user_id, finance_type, completed);
