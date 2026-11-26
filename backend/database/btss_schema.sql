
-- =========================================
-- BULINGA TSS STUDENT MANAGEMENT SYSTEM
-- DATABASE SETUP
-- =========================================

CREATE DATABASE IF NOT EXISTS btss_db;

USE btss_db;

-- =========================================
-- 1. USERS TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS users (
    UserID INT AUTO_INCREMENT PRIMARY KEY,
    Username VARCHAR(50) NOT NULL UNIQUE,
    Password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'staff'
);

-- =========================================
-- 2. STUDENTS TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS students (
    studentID INT AUTO_INCREMENT PRIMARY KEY,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    Gender VARCHAR(20),
    DateOfBirth DATE,
    `Class` VARCHAR(100),
    ClassID INT NULL,
    PhoneNumber VARCHAR(30),
    email VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================
-- 3. TEACHERS TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS teachers (
    teacherID INT AUTO_INCREMENT PRIMARY KEY,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    Gender VARCHAR(20),
    PhoneNumber VARCHAR(30),
    email VARCHAR(150),
    Subject VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================
-- 4. CLASSES TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS classes (
    classID INT AUTO_INCREMENT PRIMARY KEY,
    ClassName VARCHAR(100) NOT NULL,
    Level VARCHAR(30),
    Department VARCHAR(100),
    ClassTeacherID INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_classes_class_teacher
        FOREIGN KEY (ClassTeacherID) REFERENCES teachers(teacherID)
        ON DELETE SET NULL ON UPDATE CASCADE
);

-- =========================================
-- DATABASE INDEXES
-- =========================================

CREATE INDEX idx_student_name
ON students (FirstName, LastName);

CREATE INDEX idx_teacher_name
ON teachers (FirstName, LastName);

CREATE INDEX idx_class_name
ON classes (ClassName);

-- =========================================
-- DATABASE SETUP COMPLETED
-- =========================================

SELECT 'BTSS database setup completed successfully!'
AS Message;


-- Link students to their class for reliable enrollment totals.
ALTER TABLE students
    ADD CONSTRAINT fk_students_class
    FOREIGN KEY (ClassID) REFERENCES classes(classID)
    ON DELETE SET NULL ON UPDATE CASCADE;
