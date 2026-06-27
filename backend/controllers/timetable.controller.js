const db = require('../config/database');
const { getTeacherClassIds } = require('../utils/classAccess');

exports.getTimetable = async (req, res) => {
  try {
    const role = req.userRole;
    const userId = req.userId;
    const { day } = req.query;

    let dayFilter = '';
    const params = [];

    if (day) {
      dayFilter = ' AND t.day_of_week = ?';
      params.push(day);
    }

    const orderBy = ` ORDER BY FIELD(t.day_of_week, 'Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'), t.start_time ASC`;

    if (role === 'teacher') {
      const classIds = await getTeacherClassIds(userId);
      if (classIds.length === 0) return res.json([]);

      const [timetable] = await db.query(
        `SELECT t.id, t.class_id, t.subject_id, t.teacher_id, t.day_of_week, t.start_time, t.end_time,
                c.name as class_name, c.section as class_section, s.name as subject_name
         FROM timetables t
         JOIN classes c ON t.class_id = c.id
         JOIN subjects s ON t.subject_id = s.id
         WHERE t.class_id IN (?)${dayFilter}${orderBy}`,
        [classIds, ...params]
      );
      return res.json(timetable);
    }

    if (role === 'student') {
      const [enrollments] = await db.query('SELECT class_id FROM enrollments WHERE student_id = ?', [userId]);
      if (enrollments.length === 0) return res.json([]);

      const classIds = enrollments.map((e) => e.class_id);
      const [timetable] = await db.query(
        `SELECT t.id, t.class_id, t.subject_id, t.teacher_id, t.day_of_week, t.start_time, t.end_time,
                c.name as class_name, c.section as class_section, s.name as subject_name,
                CONCAT(p.first_name, ' ', p.last_name) as teacher_name
         FROM timetables t
         JOIN classes c ON t.class_id = c.id
         JOIN subjects s ON t.subject_id = s.id
         LEFT JOIN profiles p ON t.teacher_id = p.user_id
         WHERE t.class_id IN (?)${dayFilter}${orderBy}`,
        [classIds, ...params]
      );
      return res.json(timetable);
    }

    // admin
    const [allTimetables] = await db.query(
      `SELECT t.id, t.class_id, t.subject_id, t.teacher_id, t.day_of_week, t.start_time, t.end_time,
              c.name as class_name, c.section as class_section, s.name as subject_name,
              CONCAT(p.first_name, ' ', p.last_name) as teacher_name
       FROM timetables t
       JOIN classes c ON t.class_id = c.id
       JOIN subjects s ON t.subject_id = s.id
       LEFT JOIN profiles p ON t.teacher_id = p.user_id
       WHERE 1=1${dayFilter}${orderBy}`,
      params
    );
    res.json(allTimetables);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching timetable', error: error.message });
  }
};
