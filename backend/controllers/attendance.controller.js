const db = require('../config/database');
const { teacherOwnsClass } = require('../utils/classAccess');

exports.getAttendance = async (req, res) => {
  try {
    const role = req.userRole;
    const userId = req.userId;

    if (role === 'student') {
      const [attendance] = await db.query(
        `SELECT a.*, c.name as class_name, c.section as class_section
         FROM attendance a
         JOIN classes c ON a.class_id = c.id
         WHERE a.student_id = ?
         ORDER BY a.date DESC`,
        [userId]
      );
      return res.json(attendance);
    }

    res.json([]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching attendance', error: error.message });
  }
};

exports.getClassAttendanceForDate = async (req, res) => {
  try {
    const classId = parseInt(req.params.classId, 10);
    let { date } = req.query;

    if (req.userRole === 'teacher' && !(await teacherOwnsClass(req.userId, classId))) {
      return res.status(403).json({ message: 'You do not manage this class.' });
    }

    if (!date) {
      date = new Date().toISOString().split('T')[0];
    }

    const [students] = await db.query(
      `SELECT u.id as student_id, u.email as student_email,
              p.first_name as student_first_name, p.last_name as student_last_name,
              a.status as attendance_status, a.id as attendance_id
       FROM enrollments e
       JOIN users u ON e.student_id = u.id
       LEFT JOIN profiles p ON u.id = p.user_id
       LEFT JOIN attendance a ON a.student_id = u.id AND a.class_id = e.class_id AND a.date = ?
       WHERE e.class_id = ?
       ORDER BY p.first_name, p.last_name`,
      [date, classId]
    );

    res.json(students);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching class attendance', error: error.message });
  }
};

exports.recordAttendance = async (req, res) => {
  try {
    const { classId, date, records } = req.body;

    if (!classId || !date || !records || !Array.isArray(records)) {
      return res.status(400).json({ message: 'Class ID, date, and records are required.' });
    }

    if (!(await teacherOwnsClass(req.userId, classId))) {
      return res.status(403).json({ message: 'You can only mark attendance for your classes.' });
    }

    for (const record of records) {
      const { studentId, status } = record;
      if (!studentId || !status) continue;
      if (!['present', 'absent'].includes(status)) continue;

      const [existing] = await db.query(
        'SELECT id FROM attendance WHERE student_id = ? AND class_id = ? AND date = ?',
        [studentId, classId, date]
      );

      if (existing.length > 0) {
        await db.query('UPDATE attendance SET status = ? WHERE id = ?', [status, existing[0].id]);
      } else {
        await db.query(
          'INSERT INTO attendance (student_id, class_id, date, status) VALUES (?, ?, ?, ?)',
          [studentId, classId, date, status]
        );
      }
    }

    res.json({ message: 'Attendance recorded successfully!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error recording attendance', error: error.message });
  }
};
