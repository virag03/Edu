const bcrypt = require('bcryptjs');
const db = require('../config/database');

exports.createUser = async (req, res) => {
  try {
    const { email, password, role, firstName, lastName, phone, address } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({ message: 'Email, password, and role are required.' });
    }
    if (!['admin', 'teacher', 'student'].includes(role)) {
      return res.status(400).json({ message: 'Role must be admin, teacher, or student.' });
    }

    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'User already exists with this email.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const [userResult] = await db.query(
      'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
      [email, passwordHash, role]
    );

    const userId = userResult.insertId;
    await db.query(
      'INSERT INTO profiles (user_id, first_name, last_name, phone, address) VALUES (?, ?, ?, ?, ?)',
      [userId, firstName || '', lastName || '', phone || '', address || '']
    );

    res.status(201).json({ message: 'User created successfully!', userId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creating user', error: error.message });
  }
};

exports.createClass = async (req, res) => {
  try {
    const { name, section, teacherId } = req.body;
    if (!name || !section || !teacherId) {
      return res.status(400).json({ message: 'Class name, section, and teacher are required.' });
    }

    const [teachers] = await db.query('SELECT id FROM users WHERE id = ? AND role = ?', [teacherId, 'teacher']);
    if (teachers.length === 0) {
      return res.status(400).json({ message: 'Invalid teacher.' });
    }

    const [result] = await db.query(
      'INSERT INTO classes (name, section, teacher_id) VALUES (?, ?, ?)',
      [name, section, teacherId]
    );
    await db.query('INSERT INTO subjects (name, class_id) VALUES (?, ?)', ['General', result.insertId]);

    res.status(201).json({ message: 'Class created successfully!', classId: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creating class', error: error.message });
  }
};

exports.createSubject = async (req, res) => {
  try {
    const { name, classId } = req.body;
    if (!name || !classId) {
      return res.status(400).json({ message: 'Subject name and class ID are required.' });
    }

    const [result] = await db.query('INSERT INTO subjects (name, class_id) VALUES (?, ?)', [name, classId]);
    res.status(201).json({ message: 'Subject created successfully!', subjectId: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creating subject', error: error.message });
  }
};

exports.enrollStudent = async (req, res) => {
  try {
    const { studentId, classId } = req.body;
    if (!studentId || !classId) {
      return res.status(400).json({ message: 'Student ID and class ID are required.' });
    }

    const [students] = await db.query('SELECT role FROM users WHERE id = ?', [studentId]);
    if (students.length === 0 || students[0].role !== 'student') {
      return res.status(400).json({ message: 'Invalid student.' });
    }

    const [existing] = await db.query(
      'SELECT * FROM enrollments WHERE student_id = ? AND class_id = ?',
      [studentId, classId]
    );
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Student is already enrolled.' });
    }

    await db.query('INSERT INTO enrollments (student_id, class_id) VALUES (?, ?)', [studentId, classId]);
    res.status(201).json({ message: 'Student enrolled successfully!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error enrolling student', error: error.message });
  }
};

exports.createTimetableSlot = async (req, res) => {
  try {
    const { classId, subjectName, teacherId, dayOfWeek, startTime, endTime } = req.body;
    const { normalizeTime } = require('../utils/dateHelpers');
    const VALID_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    if (!classId || !subjectName || !teacherId || !dayOfWeek || !startTime || !endTime) {
      return res.status(400).json({ message: 'Class, subject name, teacher, day, and times are required.' });
    }

    if (!VALID_DAYS.includes(dayOfWeek)) {
      return res.status(400).json({ message: 'Invalid day. Use Monday–Saturday.' });
    }

    const start = normalizeTime(startTime);
    const end = normalizeTime(endTime);
    if (!start || !end) {
      return res.status(400).json({ message: 'Use time format HH:MM (e.g. 09:00).' });
    }

    let subjectId;
    const [existingSubjects] = await db.query('SELECT id FROM subjects WHERE name = ? AND class_id = ?', [subjectName, classId]);
    if (existingSubjects.length > 0) {
      subjectId = existingSubjects[0].id;
    } else {
      const [insertRes] = await db.query('INSERT INTO subjects (name, class_id) VALUES (?, ?)', [subjectName, classId]);
      subjectId = insertRes.insertId;
    }

    await db.query(
      'INSERT INTO timetables (class_id, subject_id, teacher_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)',
      [classId, subjectId, teacherId, dayOfWeek, start, end]
    );
    res.status(201).json({ message: `Timetable slot created for ${dayOfWeek}!` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creating timetable slot', error: error.message });
  }
};

exports.getLists = async (req, res) => {
  try {
    const role = req.userRole;

    if (role === 'teacher') {
      const [classes] = await db.query(
        'SELECT id, name, section FROM classes WHERE teacher_id = ? ORDER BY name, section',
        [req.userId]
      );
      const classIds = classes.map((c) => c.id);
      let subjects = [];
      if (classIds.length) {
        [subjects] = await db.query(
          `SELECT s.id, s.name, s.class_id FROM subjects s WHERE s.class_id IN (?) ORDER BY s.name`,
          [classIds]
        );
      }
      return res.json({ classes, subjects, teachers: [], students: [] });
    }

    const [classes] = await db.query(
      `SELECT c.id, c.name, c.section, c.teacher_id,
              CONCAT(p.first_name, ' ', p.last_name) as teacher_name
       FROM classes c
       LEFT JOIN profiles p ON c.teacher_id = p.user_id
       ORDER BY c.name, c.section`
    );
    const [subjects] = await db.query(
      'SELECT s.id, s.name, s.class_id, c.name as class_name FROM subjects s JOIN classes c ON s.class_id = c.id ORDER BY s.name'
    );
    const [teachers] = await db.query(
      `SELECT u.id, u.email, p.first_name, p.last_name FROM users u
       LEFT JOIN profiles p ON u.id = p.user_id WHERE u.role = 'teacher' ORDER BY p.first_name`
    );
    const [students] = await db.query(
      `SELECT u.id, u.email, p.first_name, p.last_name FROM users u
       LEFT JOIN profiles p ON u.id = p.user_id WHERE u.role = 'student' ORDER BY p.first_name`
    );

    res.json({ classes, subjects, teachers, students });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching lookup lists', error: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (parseInt(id, 10) === req.userId) {
      return res.status(400).json({ message: 'Cannot delete your own account.' });
    }
    await db.query('DELETE FROM users WHERE id = ?', [id]);
    res.json({ message: 'User deleted.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error deleting user', error: error.message });
  }
};

exports.deleteClass = async (req, res) => {
  try {
    await db.query('DELETE FROM classes WHERE id = ?', [req.params.id]);
    res.json({ message: 'Class deleted.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error deleting class', error: error.message });
  }
};
