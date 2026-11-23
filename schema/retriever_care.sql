-- Retriever CARE: local MySQL schema for aggregate metrics and dashboard user accounts.
-- MySQL 8.0.16+ (8.4 LTS recommended). Safe to run multiple times.
-- This script creates tables; it does not import workbook rows or create user accounts.

CREATE DATABASE IF NOT EXISTS retriever_care
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE retriever_care;

CREATE TABLE IF NOT EXISTS weekly_metrics (
    week_start DATE NOT NULL,
    `year` SMALLINT UNSIGNED NOT NULL,
    `month` TINYINT UNSIGNED NOT NULL,
    iso_week TINYINT UNSIGNED NOT NULL,
    semester VARCHAR(60) NULL,
    week_of_period SMALLINT UNSIGNED NULL,
    in_session BOOLEAN NOT NULL DEFAULT FALSE,
    midterm_flag BOOLEAN NOT NULL DEFAULT FALSE,
    finals_flag BOOLEAN NOT NULL DEFAULT FALSE,
    break_flag BOOLEAN NOT NULL DEFAULT FALSE,
    total_requests INT UNSIGNED NOT NULL,
    unique_students INT UNSIGNED NULL,
    food_pounds DECIMAL(12, 2) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (week_start),
    INDEX idx_weekly_semester (`year`, semester, week_start),
    CONSTRAINT chk_weekly_month CHECK (`month` BETWEEN 1 AND 12),
    CONSTRAINT chk_weekly_iso_week CHECK (iso_week BETWEEN 1 AND 53),
    CONSTRAINT chk_weekly_in_session CHECK (in_session IN (0, 1)),
    CONSTRAINT chk_weekly_midterm CHECK (midterm_flag IN (0, 1)),
    CONSTRAINT chk_weekly_finals CHECK (finals_flag IN (0, 1)),
    CONSTRAINT chk_weekly_break CHECK (break_flag IN (0, 1))
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS sync_runs (
    sync_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    source_name VARCHAR(255) NOT NULL,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL DEFAULT NULL,
    status ENUM('running', 'success', 'failed') NOT NULL DEFAULT 'running',
    rows_processed INT UNSIGNED NOT NULL DEFAULT 0,
    rows_inserted INT UNSIGNED NOT NULL DEFAULT 0,
    rows_updated INT UNSIGNED NOT NULL DEFAULT 0,
    error_message TEXT NULL,
    PRIMARY KEY (sync_id),
    INDEX idx_sync_started_at (started_at)
) ENGINE = InnoDB;

-- User accounts for dashboard access. This creates account records only;
-- login, password hashing, invitations, and authorization belong in the API.
CREATE TABLE IF NOT EXISTS users (
    user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NULL,
    role ENUM('staff', 'leader', 'admin') NOT NULL DEFAULT 'staff',
    status ENUM('pending', 'active', 'disabled') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP NULL DEFAULT NULL,

    PRIMARY KEY (user_id),
    UNIQUE KEY uq_users_email (email),
    INDEX idx_users_role_status (role, status)
) ENGINE = InnoDB;
