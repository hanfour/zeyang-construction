-- Migration: Add Hot Projects display page option
-- Date: 2025-01-09

-- Update display_page column to ENUM type with all options
-- Including '澤暘作品' (hidden in admin but kept for backward compatibility)
ALTER TABLE `projects` 
  MODIFY COLUMN `display_page` ENUM('開發專區', '澤暘作品', '熱銷個案') DEFAULT '開發專區';

-- Note: '澤暘作品' is kept in database for backward compatibility
-- but will be hidden from admin interface

-- Add index for better query performance
-- This might already exist, so using IF NOT EXISTS equivalent
ALTER TABLE `projects` ADD INDEX IF NOT EXISTS `idx_display_page` (`display_page`);