const db = require('../config/database');

exports.getPublicClasses = async (_req, res) => {
  try {
    const [classes] = await db.query(
      `SELECT c.id, c.name, c.section,
              CONCAT(p.first_name, ' ', p.last_name) as teacher_name
       FROM classes c
       JOIN users u ON c.teacher_id = u.id
       LEFT JOIN profiles p ON u.id = p.user_id
       ORDER BY c.name, c.section`
    );
    res.json(classes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching classes', error: error.message });
  }
};
