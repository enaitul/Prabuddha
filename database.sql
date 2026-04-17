-- Create Database
CREATE DATABASE IF NOT EXISTS techfest;
USE techfest;

-- =========================
-- 1. USERS TABLE
-- =========================
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    college VARCHAR(255) NOT NULL,
    year INT NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('participant', 'organizer') DEFAULT 'participant'
);

-- =========================
-- 2. EVENTS TABLE
-- =========================
CREATE TABLE IF NOT EXISTS events (
    event_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    rules TEXT NOT NULL,
    schedule DATETIME NOT NULL,
    venue VARCHAR(255) NOT NULL,
    prize VARCHAR(255)
);

-- =========================
-- 3. REGISTRATIONS TABLE
-- =========================
CREATE TABLE IF NOT EXISTS registrations (
    registration_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    event_id INT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE
);

-- =========================
-- 4. QUERIES TABLE
-- =========================
CREATE TABLE IF NOT EXISTS queries (
    query_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    question TEXT NOT NULL,
    response TEXT,
    status ENUM('pending', 'resolved') DEFAULT 'pending',

    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);