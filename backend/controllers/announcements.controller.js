const db = require('../config/database');
const { teacherOwnsClass, getTeacherClassIds } = require('../utils/classAccess');

exports.getAnnouncements = async (req, res) => {
  try {
    const role = req.userRole;
    const userId = req.userId;

    if (role === 'admin') {
      const [announcements] = await db.query(
        `SELECT a.*, p.first_name as author, c.name as class_name, c.section as class_section
         FROM announcements a
         LEFT JOIN profiles p ON a.created_by = p.user_id
         LEFT JOIN classes c ON a.class_id = c.id
         ORDER BY a.created_at DESC`
      );
      return res.json(announcements);
    }

    if (role === 'teacher') {
      const classIds = await getTeacherClassIds(userId);
      const [announcements] = await db.query(
        `SELECT a.*, p.first_name as author, c.name as class_name, c.section as class_section
         FROM announcements a
         LEFT JOIN profiles p ON a.created_by = p.user_id
         LEFT JOIN classes c ON a.class_id = c.id
         WHERE (a.scope = 'school' AND a.target_role IN ('all', 'teacher'))
            OR (a.scope = 'class' AND a.class_id IN (?))
         ORDER BY a.created_at DESC`,
        [classIds.length ? classIds : [0]]
      );
      return res.json(announcements);
    }

    if (role === 'student') {
      const [enrollments] = await db.query('SELECT class_id FROM enrollments WHERE student_id = ?', [userId]);
      const classIds = enrollments.map((e) => e.class_id);

      const [announcements] = await db.query(
        `SELECT a.*, p.first_name as author, c.name as class_name, c.section as class_section
         FROM announcements a
         LEFT JOIN profiles p ON a.created_by = p.user_id
         LEFT JOIN classes c ON a.class_id = c.id
         WHERE (a.scope = 'school' AND a.target_role IN ('all', 'student'))
            OR (a.scope = 'class' AND a.class_id IN (?))
         ORDER BY a.created_at DESC`,
        [classIds.length ? classIds : [0]]
      );
      return res.json(announcements);
    }

    res.json([]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching announcements' });
  }
};

exports.createAnnouncement = async (req, res) => {
  try {
    const { title, content, scope, class_id, target_role } = req.body;
    const role = req.userRole;

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required.' });
    }

    const noticeScope = scope || 'school';

    if (noticeScope === 'class') {
      if (!class_id) {
        return res.status(400).json({ message: 'Class is required for class notices.' });
      }
      if (role === 'teacher' && !(await teacherOwnsClass(req.userId, class_id))) {
        return res.status(403).json({ message: 'You can only post notices for your classes.' });
      }
      await db.query(
        "INSERT INTO announcements (title, content, scope, class_id, target_role, created_by) VALUES (?, ?, 'class', ?, 'student', ?)",
        [title, content, class_id, req.userId]
      );
    } else {
      if (role !== 'admin' && role !== 'teacher') {
        return res.status(403).json({ message: 'Not allowed to post school-wide notices.' });
      }
      await db.query(
        "INSERT INTO announcements (title, content, scope, class_id, target_role, created_by) VALUES (?, ?, 'school', NULL, ?, ?)",
        [title, content, target_role || 'all', req.userId]
      );
    }

    res.status(201).json({ message: 'Notice published successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creating announcement' });
  }
};
