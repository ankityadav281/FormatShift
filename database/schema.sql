-- ====================================================================
-- FormatShift Database Schema
-- Universal Anonymous File Conversion Platform
-- Database: formatshift_db
-- ====================================================================

CREATE DATABASE IF NOT EXISTS `formatshift_db`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `formatshift_db`;

-- Drop legacy table if present
DROP TABLE IF EXISTS `users`;

-- Table 1: conversions
-- Stores anonymous conversion job metadata and lifecycle states
CREATE TABLE IF NOT EXISTS `conversions` (
  `id` VARCHAR(36) PRIMARY KEY,
  `public_conversion_id` VARCHAR(64) NOT NULL UNIQUE,
  `session_reference` VARCHAR(64) NULL,
  `original_filename` VARCHAR(255) NOT NULL,
  `source_format` VARCHAR(50) NOT NULL,
  `target_format` VARCHAR(50) NOT NULL,
  `input_size` BIGINT NOT NULL,
  `output_size` BIGINT NULL,
  `status` ENUM('pending', 'uploading', 'validating', 'processing', 'completed', 'failed', 'expired', 'cancelled') DEFAULT 'pending',
  `safe_error_code` VARCHAR(100) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `completed_at` TIMESTAMP NULL,
  `expires_at` TIMESTAMP NULL,
  INDEX `idx_conversions_public_id` (`public_conversion_id`),
  INDEX `idx_conversions_session_ref` (`session_reference`),
  INDEX `idx_conversions_status` (`status`),
  INDEX `idx_conversions_expires_at` (`expires_at`),
  INDEX `idx_conversions_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 2: conversion_files
-- Maps private internal storage files to conversion records
CREATE TABLE IF NOT EXISTS `conversion_files` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `conversion_id` VARCHAR(36) NOT NULL,
  `storage_key` VARCHAR(255) NOT NULL,
  `file_role` ENUM('input', 'output') NOT NULL,
  `file_size` BIGINT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_conversion_files_conversion`
    FOREIGN KEY (`conversion_id`) REFERENCES `conversions` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  INDEX `idx_files_conversion_id` (`conversion_id`),
  INDEX `idx_files_storage_key` (`storage_key`),
  INDEX `idx_files_role` (`file_role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
