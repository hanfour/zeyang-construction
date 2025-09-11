-- MySQL 5.7 Compatibility Migration
-- Convert JSON columns to TEXT for MySQL 5.7 compatibility

-- Modify projects table if it has JSON columns
ALTER TABLE `projects` 
  MODIFY COLUMN `features` TEXT DEFAULT NULL,
  MODIFY COLUMN `featuresEn` TEXT DEFAULT NULL;

-- Modify activity_logs table if it has JSON columns  
ALTER TABLE `activity_logs`
  MODIFY COLUMN `details` TEXT DEFAULT NULL;

-- Modify settings table enum to use 'text' instead of 'json'
ALTER TABLE `settings` 
  MODIFY COLUMN `type` enum('string','number','boolean','text') DEFAULT 'string';

-- Note: Application code must handle JSON.stringify() for writing
-- and JSON.parse() for reading these TEXT columns