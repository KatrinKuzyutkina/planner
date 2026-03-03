-- Schema changes for notes table
-- add title column so each note can have a separate heading

ALTER TABLE notes
  ADD COLUMN title VARCHAR(255) NULL AFTER id;

-- optionally update existing code to handle title when inserting/updating/selecting
