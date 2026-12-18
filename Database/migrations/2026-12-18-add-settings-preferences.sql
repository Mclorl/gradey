-- Gradey preferences migration (MySQL 8+ / MariaDB)
-- Adds explicit, queryable preference columns while keeping settings_json.
-- Run once on databases created before the preferences columns existed.
-- Fresh installs already include these columns via Database/schema.sql.

USE gradey_db;

ALTER TABLE user_settings
    ADD COLUMN language VARCHAR(10) NOT NULL DEFAULT 'en' AFTER settings_json,
    ADD COLUMN time_zone VARCHAR(64) NOT NULL DEFAULT 'Asia/Manila' AFTER language,
    ADD COLUMN streak_reminders TINYINT(1) NOT NULL DEFAULT 1 AFTER time_zone,
    ADD COLUMN notify_deadline TINYINT(1) NOT NULL DEFAULT 1 AFTER streak_reminders,
    ADD COLUMN notify_exam TINYINT(1) NOT NULL DEFAULT 1 AFTER notify_deadline,
    ADD COLUMN notify_achievements TINYINT(1) NOT NULL DEFAULT 1 AFTER notify_exam,
    ADD COLUMN notify_low_grade TINYINT(1) NOT NULL DEFAULT 1 AFTER notify_achievements,
    ADD COLUMN notify_quests TINYINT(1) NOT NULL DEFAULT 1 AFTER notify_low_grade,
    ADD COLUMN auto_calc TINYINT(1) NOT NULL DEFAULT 1 AFTER notify_quests,
    ADD COLUMN email_notifications TINYINT(1) NOT NULL DEFAULT 0 AFTER auto_calc;

-- Backfill from existing JSON where possible (MySQL 5.7+/8 JSON functions).
UPDATE user_settings
SET language = CASE
        WHEN JSON_UNQUOTE(JSON_EXTRACT(settings_json, '$.language')) IN ('en', 'tl', 'ceb')
            THEN JSON_UNQUOTE(JSON_EXTRACT(settings_json, '$.language'))
        WHEN JSON_UNQUOTE(JSON_EXTRACT(settings_json, '$.language')) IN ('English', 'english')
            THEN 'en'
        WHEN JSON_UNQUOTE(JSON_EXTRACT(settings_json, '$.language')) IN ('Filipino', 'Tagalog', 'tl')
            THEN 'tl'
        WHEN JSON_UNQUOTE(JSON_EXTRACT(settings_json, '$.language')) IN ('Bisaya', 'Cebuano', 'ceb')
            THEN 'ceb'
        ELSE 'en'
    END,
    time_zone = COALESCE(
        NULLIF(JSON_UNQUOTE(JSON_EXTRACT(settings_json, '$.timeZone')), ''),
        'Asia/Manila'
    ),
    streak_reminders = COALESCE(JSON_EXTRACT(settings_json, '$.streakReminders'), 1),
    notify_deadline = COALESCE(JSON_EXTRACT(settings_json, '$.notifyDeadline'), 1),
    notify_exam = COALESCE(JSON_EXTRACT(settings_json, '$.notifyExam'), 1),
    notify_achievements = COALESCE(JSON_EXTRACT(settings_json, '$.notifyAchievements'), 1),
    notify_low_grade = COALESCE(JSON_EXTRACT(settings_json, '$.notifyLowGrade'), 1),
    notify_quests = COALESCE(JSON_EXTRACT(settings_json, '$.notifyQuests'), 1),
    auto_calc = COALESCE(JSON_EXTRACT(settings_json, '$.autoCalc'), 1),
    -- Email delivery is not implemented; always persist false.
    email_notifications = 0
WHERE JSON_VALID(settings_json);

-- Keep language values strict.
UPDATE user_settings SET language = 'en' WHERE language NOT IN ('en', 'tl', 'ceb');
UPDATE user_settings SET time_zone = 'Asia/Manila' WHERE time_zone IS NULL OR time_zone = '' OR LENGTH(time_zone) > 64;
