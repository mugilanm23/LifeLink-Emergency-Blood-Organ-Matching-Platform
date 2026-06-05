-- Create Database if not exists
CREATE DATABASE IF NOT EXISTS `lifelink`;
USE `lifelink`;

-- 1. Users Table (handles Donors, Hospitals, and Admins)
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('donor', 'hospital', 'admin') NOT NULL,
  `blood_group` VARCHAR(10) NULL, -- Optional (only applicable for donors, or hospital inventory later)
  `city` VARCHAR(100) NULL,        -- Optional (donors and hospitals)
  `availability` BOOLEAN DEFAULT TRUE, -- Only relevant for donors
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Emergency Blood & Organ Requests Table (created by Hospitals)
CREATE TABLE IF NOT EXISTS `emergency_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `hospital_id` INT NOT NULL,
  `blood_group` VARCHAR(10) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `urgency` ENUM('low', 'medium', 'high', 'critical') NOT NULL,
  `status` ENUM('active', 'resolved') DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`hospital_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Matches Table (matches generated between request and eligible donors)
CREATE TABLE IF NOT EXISTS `matches` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `request_id` INT NOT NULL,
  `donor_id` INT NOT NULL,
  `status` ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`request_id`) REFERENCES `emergency_requests`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`donor_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  UNIQUE KEY `unique_request_donor` (`request_id`, `donor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
