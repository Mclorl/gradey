-- Gradey MySQL Schema
CREATE DATABASE IF NOT EXISTS gradey_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE gradey_db;

CREATE TABLE IF NOT EXISTS character_classes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(60) NOT NULL,
    tagline VARCHAR(160) NOT NULL,
    icon_path VARCHAR(255) NOT NULL,
    accent_color VARCHAR(20) NOT NULL,
    display_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nickname VARCHAR(60) NULL,
    character_class_id INT NULL,
    xp INT NOT NULL DEFAULT 0,
    level INT NOT NULL DEFAULT 1,
    overall_grade DECIMAL(5,2) NOT NULL DEFAULT 89.20,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_character_class
        FOREIGN KEY (character_class_id)
        REFERENCES character_classes(id)
        ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    username_handle VARCHAR(40) NULL,
    settings_json LONGTEXT NOT NULL,
    language VARCHAR(10) NOT NULL DEFAULT 'en',
    time_zone VARCHAR(64) NOT NULL DEFAULT 'Asia/Manila',
    streak_reminders TINYINT(1) NOT NULL DEFAULT 1,
    notify_deadline TINYINT(1) NOT NULL DEFAULT 1,
    notify_exam TINYINT(1) NOT NULL DEFAULT 1,
    notify_achievements TINYINT(1) NOT NULL DEFAULT 1,
    notify_low_grade TINYINT(1) NOT NULL DEFAULT 1,
    notify_quests TINYINT(1) NOT NULL DEFAULT 1,
    auto_calc TINYINT(1) NOT NULL DEFAULT 1,
    email_notifications TINYINT(1) NOT NULL DEFAULT 0,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_settings_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_app_state (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    username VARCHAR(40) NOT NULL DEFAULT '',
    state_json LONGTEXT NOT NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_app_state_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO character_classes (id, slug, name, tagline, icon_path, accent_color, display_order) VALUES
    (1, 'fighter', 'Fighter', 'Cuts through tough deadlines with steady discipline.', '/images/classes/fighter.png', '#E11D48', 1),
    (2, 'mage', 'Mage', 'Masters complex concepts and unlocks bonus XP.', '/images/classes/mage.png', '#9333EA', 2),
    (3, 'necromancer', 'Necromancer', 'Revives overdue tasks into unstoppable streaks.', '/images/classes/necromancer.png', '#14B8A6', 3),
    (4, 'archer', 'Archer', 'Hits every exam target with sharp precision.', '/images/classes/archer.png', '#84CC16', 4),
    (5, 'rogue', 'Rogue', 'Clears daily study quests with lightning speed.', '/images/classes/rogue.png', '#06B6D4', 5),
    (6, 'paladin', 'Paladin', 'Guards study streaks and uplifts the whole party.', '/images/classes/paladin.png', '#F59E0B', 6)
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    tagline = VALUES(tagline),
    icon_path = VALUES(icon_path),
    accent_color = VALUES(accent_color),
    display_order = VALUES(display_order);
