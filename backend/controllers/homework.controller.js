const db = require('../config/database');
const { teacherOwnsClass, getTeacherClassIds } = require('../utils/classAccess');

exports.getHomework = async (req, res) => {
  try {
    const role = req.userRole;
    const userId = req.userId;

    if (role === 'teacher') {
      const classIds = await getTeacherClassIds(userId);
      if (classIds.length === 0) return res.json([]);

      const [homework] = await db.query(
        `SELECT h.*, c.name as class_name, c.section as class_section, s.name as subject_name
         FROM homework h
         JOIN classes c ON h.class_id = c.id
         JOIN subjects s ON h.subject_id = s.id
         WHERE h.class_id IN (?)
         ORDER BY h.created_at DESC`,
        [classIds]
      );
      return res.json(homework);
    }

    if (role === 'student') {
      const [enrollments] = await db.query('SELECT class_id FROM enrollments WHERE student_id = ?', [userId]);
      if (enrollments.length === 0) return res.json([]);

      const classIds = enrollments.map((e) => e.class_id);
      const [homework] = await db.query(
        `SELECT h.*, c.name as class_name, c.section as class_section, s.name as subject_name
         FROM homework h
         JOIN classes c ON h.class_id = c.id
         JOIN subjects s ON h.subject_id = s.id
         WHERE h.class_id IN (?)
         ORDER BY h.due_date ASC`,
        [classIds]
      );
      return res.json(homework);
    }

    if (role === 'admin') {
      const [homework] = await db.query(
        `SELECT h.*, c.name as class_name, c.section as class_section, s.name as subject_name
         FROM homework h
         JOIN classes c ON h.class_id = c.id
         JOIN subjects s ON h.subject_id = s.id
         ORDER BY h.created_at DESC`
      );
      return res.json(homework);
    }

    res.json([]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching homework', error: error.message });
  }
};

exports.createHomework = async (req, res) => {
  try {
    const { description, class_id, subject_name, due_date } = req.body;
    const title = req.body.title || 'Homework';

    if (!class_id || !subject_name || !due_date) {
      return res.status(400).json({ message: 'Class, subject name, and due date are required.' });
    }
    if (!description) {
      return res.status(400).json({ message: 'Description is required.' });
    }

    const classId = parseInt(class_id, 10);
    if (!(await teacherOwnsClass(req.userId, classId))) {
      return res.status(403).json({ message: 'You can only assign homework to your own classes.' });
    }

    const attachmentUrl = req.file ? `/uploads/homework/${req.file.filename}` : null;
    if (!attachmentUrl) {
      return res.status(400).json({ message: 'Homework image is required.' });
    }

    let subjectId;
    const [existingSubjects] = await db.query('SELECT id FROM subjects WHERE name = ? AND class_id = ?', [subject_name, classId]);
    if (existingSubjects.length > 0) {
      subjectId = existingSubjects[0].id;
    } else {
      const [insertRes] = await db.query('INSERT INTO subjects (name, class_id) VALUES (?, ?)', [subject_name, classId]);
      subjectId = insertRes.insertId;
    }

    await db.query(
      'INSERT INTO homework (title, description, class_id, subject_id, teacher_id, due_date, attachment_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [title, description, classId, subjectId, req.userId, due_date, attachmentUrl]
    );

    res.status(201).json({ message: 'Homework assigned to class successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creating homework', error: error.message });
  }
};

exports.getHomeworkSubmissions = async (req, res) => {
  try {
    const { homeworkId } = req.params;
    const [hw] = await db.query('SELECT teacher_id, class_id FROM homework WHERE id = ?', [homeworkId]);
    if (hw.length === 0) return res.status(404).json({ message: 'Homework not found' });

    const [submissions] = await db.query(
      `SELECT u.id as student_id, u.email as student_email,
              p.first_name as student_first_name, p.last_name as student_last_name,
              hs.id as submission_id, hs.status, hs.file_url as submission_text, hs.grade, hs.feedback, hs.submitted_at
       FROM homework h
       JOIN enrollments e ON h.class_id = e.class_id
       JOIN users u ON e.student_id = u.id
       LEFT JOIN profiles p ON u.id = p.user_id
       LEFT JOIN homework_submissions hs ON hs.student_id = u.id AND hs.homework_id = h.id
       WHERE h.id = ?
       ORDER BY p.first_name, p.last_name`,
      [homeworkId]
    );
    res.json(submissions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching submissions', error: error.message });
  }
};

exports.gradeHomework = async (req, res) => {
  try {
    const { homeworkId } = req.params;
    const { studentId, grade, feedback } = req.body;
    if (!studentId || !grade) {
      return res.status(400).json({ message: 'Student ID and Grade are required.' });
    }

    const [hw] = await db.query('SELECT teacher_id FROM homework WHERE id = ?', [homeworkId]);
    if (hw.length === 0) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const [existing] = await db.query(
      'SELECT id FROM homework_submissions WHERE homework_id = ? AND student_id = ?',
      [homeworkId, studentId]
    );

    if (existing.length > 0) {
      await db.query(
        "UPDATE homework_submissions SET status = 'graded', grade = ?, feedback = ? WHERE id = ?",
        [grade, feedback || '', existing[0].id]
      );
    } else {
      await db.query(
        "INSERT INTO homework_submissions (homework_id, student_id, status, grade, feedback, file_url) VALUES (?, ?, 'graded', ?, ?, '')",
        [homeworkId, studentId, grade, feedback || '']
      );
    }
    res.json({ message: 'Homework graded successfully!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error grading homework', error: error.message });
  }
};
