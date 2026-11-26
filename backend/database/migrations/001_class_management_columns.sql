-- BTSS class-management schema update
-- Run this ONCE in phpMyAdmin > btss_db > SQL.
-- If either column already exists, skip that ALTER statement.

USE btss_db;

-- The class controller joins classes to teachers through ClassTeacherID.
ALTER TABLE classes
    ADD COLUMN ClassTeacherID INT NULL AFTER Department;

-- Student enrollment counts use students.ClassID.
ALTER TABLE students
    ADD COLUMN ClassID INT NULL AFTER `Class`;

-- Add indexes to support the joins and counts.
CREATE INDEX idx_classes_teacher ON classes (ClassTeacherID);
CREATE INDEX idx_students_class ON students (ClassID);

-- Optional foreign keys (run only if these constraints are not already present).
ALTER TABLE classes
    ADD CONSTRAINT fk_classes_class_teacher
    FOREIGN KEY (ClassTeacherID) REFERENCES teachers(teacherID)
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE students
    ADD CONSTRAINT fk_students_class
    FOREIGN KEY (ClassID) REFERENCES classes(classID)
    ON DELETE SET NULL ON UPDATE CASCADE;
