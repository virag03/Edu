-- Run this on an existing school_management database to upgrade schema
USE school_management;

-- Remove parent accounts (convert to student or delete)
UPDATE users SET role = 'student' WHERE role = 'parent';

ALTER TABLE users MODIFY role ENUM('admin', 'teacher', 'student') NOT NULL;

DROP TABLE IF EXISTS parent_student;

-- Classes: add teacher ownership
ALTER TABLE classes ADD COLUMN IF NOT EXISTS teacher_id INT NULL AFTER section;
ALTER TABLE classes ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Assign orphan classes to first teacher if any
UPDATE classes c SET teacher_id = (SELECT id FROM users WHERE role = 'teacher' LIMIT 1) WHERE teacher_id IS NULL;

ALTER TABLE classes MODIFY teacher_id INT NOT NULL;

-- Attendance: P/A only
UPDATE attendance SET status = 'present' WHERE status = 'late';
ALTER TABLE attendance MODIFY status ENUM('present', 'absent') NOT NULL;

-- Announcements: class + school scope
ALTER TABLE announcements ADD COLUMN IF NOT EXISTS scope ENUM('school', 'class') NOT NULL DEFAULT 'school' AFTER content;
ALTER TABLE announcements ADD COLUMN IF NOT EXISTS class_id INT NULL AFTER scope;
ALTER TABLE announcements MODIFY target_role ENUM('all', 'admin', 'teacher', 'student') DEFAULT 'all';

ALTER TABLE announcements ADD CONSTRAINT fk_announcement_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE;

-- Timetables: date-wise slots
ALTER TABLE timetables ADD COLUMN IF NOT EXISTS slot_date DATE NULL AFTER teacher_id;
UPDATE timetables SET slot_date = CURDATE() WHERE slot_date IS NULL;
ALTER TABLE timetables MODIFY slot_date DATE NOT NULL;
