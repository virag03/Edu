const db = require('../config/database');
const { teacherOwnsClass, getTeacherClassIds } = require('../utils/classAccess');

exports.createClass = async (req, res) => {
  try {
    const { name, section } = req.body;
    if (!name || !section) {
      return res.status(400).json({ message: 'Class name and section are required (e.g. name: 10th, section: B).' });
    }

    const [existing] = await db.query(
      'SELECT id FROM classes WHERE name = ? AND section = ?',
      [name.trim(), section.trim()]
    );
    if (existing.length > 0) {
      return res.status(400).json({ message: 'This class already exists.' });
    }

    const [result] = await db.query(
      'INSERT INTO classes (name, section, teacher_id) VALUES (?, ?, ?)',
      [name.trim(), section.trim(), req.userId]
    );
    const classId = result.insertId;

    await db.query('INSERT INTO subjects (name, class_id) VALUES (?, ?)', ['General', classId]);

    res.status(201).json({
      message: 'Class created successfully! Students can now register for this class.',
      classId,
      displayName: `${name} ${section}`,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creating class', error: error.message });
  }
};

exports.getMyClasses = async (req, res) => {
  try {
    const [classes] = await db.query(
      `SELECT c.id, c.name, c.section,
              (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id) as student_count
       FROM classes c
       ORDER BY c.name, c.section`
    );
    res.json(classes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching classes', error: error.message });
  }
};

exports.getClassStudents = async (req, res) => {
  try {
    const classId = parseInt(req.params.classId, 10);
    if (!(await teacherOwnsClass(req.userId, classId))) {
      return res.status(403).json({ message: 'You do not manage this class.' });
    }

    const [students] = await db.query(
      `SELECT u.id, u.email, p.first_name, p.last_name, p.phone
       FROM enrollments e
       JOIN users u ON e.student_id = u.id
       LEFT JOIN profiles p ON u.id = p.user_id
       WHERE e.class_id = ? AND u.role = 'student'
       ORDER BY p.first_name, p.last_name`,
      [classId]
    );
    res.json(students);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching students', error: error.message });
  }
};

exports.getMyLists = async (req, res) => {
  try {
    const [classes] = await db.query(
      'SELECT id, name, section FROM classes ORDER BY name, section'
    );
    const [subjects] = await db.query(
      `SELECT s.id, s.name, s.class_id, c.name as class_name, c.section as class_section
       FROM subjects s
       JOIN classes c ON s.class_id = c.id
       ORDER BY s.name`
    );
    res.json({ classes, subjects });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching lists', error: error.message });
  }
};

exports.createSubject = async (req, res) => {
  try {
    const { name, classId } = req.body;
    if (!name || !classId) {
      return res.status(400).json({ message: 'Subject name and class are required.' });
    }
    if (!(await teacherOwnsClass(req.userId, classId))) {
      return res.status(403).json({ message: 'You do not manage this class.' });
    }

    const [result] = await db.query('INSERT INTO subjects (name, class_id) VALUES (?, ?)', [name, classId]);
    res.status(201).json({ message: 'Subject added', subjectId: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creating subject', error: error.message });
  }
};

exports.createTimetableSlot = async (req, res) => {
  try {
    const { classId, subjectName, dayOfWeek, startTime, endTime } = req.body;
    const { normalizeTime } = require('../utils/dateHelpers');
    const VALID_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    if (!classId || !subjectName || !dayOfWeek || !startTime || !endTime) {
      return res.status(400).json({ message: 'Class, subject, day, start time, and end time are required.' });
    }

    if (!VALID_DAYS.includes(dayOfWeek)) {
      return res.status(400).json({ message: 'Invalid day. Use Monday–Saturday.' });
    }

    const start = normalizeTime(startTime);
    const end = normalizeTime(endTime);
    if (!start || !end) {
      return res.status(400).json({ message: 'Use time format HH:MM or HH:MM:SS (e.g. 09:00).' });
    }

    if (!(await teacherOwnsClass(req.userId, classId))) {
      return res.status(403).json({ message: 'You do not manage this class.' });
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
      [classId, subjectId, req.userId, dayOfWeek, start, end]
    );
    res.status(201).json({ message: `Timetable slot added for ${dayOfWeek}.` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creating timetable', error: error.message });
  }
};

exports.deleteTimetableSlot = async (req, res) => {
  try {
    const slotId = parseInt(req.params.id, 10);
    const [rows] = await db.query('SELECT id, teacher_id FROM timetables WHERE id = ?', [slotId]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Slot not found.' });
    }
    // Allowed to delete any slot
    await db.query('DELETE FROM timetables WHERE id = ?', [slotId]);
    res.json({ message: 'Slot deleted.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error deleting slot', error: error.message });
  }
};

