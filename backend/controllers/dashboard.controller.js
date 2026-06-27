const db = require('../config/database');
const { getTeacherClassIds } = require('../utils/classAccess');
const { getDayOfWeekFromDate } = require('../utils/dateHelpers');

exports.getMetrics = async (req, res) => {
  try {
    const role = req.userRole;
    const userId = req.userId;
    let metrics = {};

    const today = new Date().toISOString().split('T')[0];
    const todayDay = getDayOfWeekFromDate(today);

    if (role === 'admin') {
      const [[{ totalStudents }]] = await db.query("SELECT COUNT(*) as totalStudents FROM users WHERE role='student'");
      const [[{ totalTeachers }]] = await db.query("SELECT COUNT(*) as totalTeachers FROM users WHERE role='teacher'");
      const [[{ totalClasses }]] = await db.query('SELECT COUNT(*) as totalClasses FROM classes');
      const [[{ totalSubjects }]] = await db.query('SELECT COUNT(*) as totalSubjects FROM subjects');

      metrics = {
        totalStudents: totalStudents || 0,
        totalTeachers: totalTeachers || 0,
        totalClasses: totalClasses || 0,
        totalSubjects: totalSubjects || 0,
        systemStatus: 'Optimal',
      };
    } else if (role === 'teacher') {
      const [[{ totalClasses }]] = await db.query(
        'SELECT COUNT(*) as totalClasses FROM classes'
      );
      const [[{ totalStudents }]] = await db.query(
        'SELECT COUNT(*) as totalStudents FROM users WHERE role="student"'
      );
      const [[{ totalHomework }]] = await db.query(
        'SELECT COUNT(*) as totalHomework FROM homework'
      );
      const [[{ upcomingClasses }]] = await db.query(
        'SELECT COUNT(*) as upcomingClasses FROM timetables WHERE day_of_week = ?',
        [todayDay]
      );

      metrics = {
        totalClasses: totalClasses || 0,
        totalStudents: totalStudents || 0,
        totalHomeworkAssigned: totalHomework || 0,
        upcomingClassesToday: upcomingClasses || 0,
      };
    } else if (role === 'student') {
      const [[{ pendingHomework }]] = await db.query(
        `SELECT COUNT(*) as pendingHomework FROM homework h
         WHERE h.class_id IN (SELECT class_id FROM enrollments WHERE student_id = ?)
           AND h.due_date >= CURDATE()`,
        [userId]
      );

      const [attendanceRows] = await db.query(
        'SELECT status, COUNT(*) as count FROM attendance WHERE student_id = ? GROUP BY status',
        [userId]
      );

      let totalDays = 0;
      let presentDays = 0;
      attendanceRows.forEach((row) => {
        totalDays += row.count;
        if (row.status === 'present') presentDays += row.count;
      });

      const attendancePercentage = totalDays > 0 ? `${Math.round((presentDays / totalDays) * 100)}%` : '100%';

      const [[{ upcomingClasses }]] = await db.query(
        `SELECT COUNT(*) as upcomingClasses FROM timetables
         WHERE class_id IN (SELECT class_id FROM enrollments WHERE student_id = ?) AND day_of_week = ?`,
        [userId, todayDay]
      );

      const [classInfo] = await db.query(
        `SELECT c.name, c.section FROM enrollments e JOIN classes c ON e.class_id = c.id WHERE e.student_id = ? LIMIT 1`,
        [userId]
      );

      metrics = {
        myClass: classInfo.length ? `${classInfo[0].name} ${classInfo[0].section}` : 'Not enrolled',
        activeHomework: pendingHomework || 0,
        attendancePercentage,
        upcomingClassesToday: upcomingClasses || 0,
      };
    }

    res.json({ metrics });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching dashboard metrics', error: error.message });
  }
};
