const db = require('../config/database');

async function teacherOwnsClass(teacherId, classId) {
  // Global access: Any teacher can manage any class.
  return true;
}

async function getTeacherClassIds(teacherId) {
  // Global access: return all classes.
  const [rows] = await db.query('SELECT id FROM classes');
  return rows.map((r) => r.id);
}

async function studentEnrolledInClass(studentId, classId) {
  const [rows] = await db.query(
    'SELECT 1 FROM enrollments WHERE student_id = ? AND class_id = ?',
    [studentId, classId]
  );
  return rows.length > 0;
}

module.exports = { teacherOwnsClass, getTeacherClassIds, studentEnrolledInClass };
