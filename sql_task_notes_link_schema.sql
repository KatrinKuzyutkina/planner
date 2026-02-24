-- SQL скрипт для добавления связи между задачами и заметками

-- Добавить колонку в таблицу tasks для связи с заметками
ALTER TABLE tasks
ADD COLUMN note_id INT NULL COMMENT 'ID привязанной заметки',
ADD FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE SET NULL,
ADD INDEX idx_note_id (user_id, note_id);
