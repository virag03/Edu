const db = require('./config/database');

async function migrate() {
  try {
    const [cols] = await db.query("SHOW COLUMNS FROM classes LIKE 'teacher_id'");
    if (cols.length === 0) {
      await db.query('ALTER TABLE classes ADD COLUMN teacher_id INT NULL AFTER section');
      const [teachers] = await db.query("SELECT id FROM users WHERE role='teacher' LIMIT 1");
      if (teachers.length > 0) {
        await db.query('UPDATE classes SET teacher_id = ? WHERE teacher_id IS NULL', [teachers[0].id]);
      }
      await db.query('ALTER TABLE classes MODIFY teacher_id INT NOT NULL');
      console.log('Added teacher_id to classes');
    } else {
      console.log('teacher_id already exists');
    }

    const [annCols] = await db.query("SHOW COLUMNS FROM announcements LIKE 'scope'");
    if (annCols.length === 0) {
      await db.query(
        "ALTER TABLE announcements ADD COLUMN scope ENUM('school','class') NOT NULL DEFAULT 'school' AFTER content"
      );
      await db.query('ALTER TABLE announcements ADD COLUMN class_id INT NULL AFTER scope');
      console.log('Updated announcements table');
    }

    const [att] = await db.query("SHOW COLUMNS FROM attendance WHERE Field='status'");
    if (att[0] && String(att[0].Type).includes('late')) {
      await db.query("UPDATE attendance SET status='present' WHERE status='late'");
      await db.query("ALTER TABLE attendance MODIFY status ENUM('present','absent') NOT NULL");
      console.log('Updated attendance to present/absent only');
    }

    await db.query('DROP TABLE IF EXISTS parent_student');

    try {
      await db.query("UPDATE users SET role='student' WHERE role='parent'");
      await db.query("ALTER TABLE users MODIFY role ENUM('admin','teacher','student') NOT NULL");
      console.log('Updated users role enum');
    } catch (e) {
      console.log('users role note:', e.message);
    }

    try {
      await db.query('ALTER TABLE classes ADD UNIQUE KEY unique_class_section (name, section)');
    } catch (e) {
      if (!e.message.includes('Duplicate')) console.log('unique key:', e.message);
    }

    const [slotDateCol] = await db.query("SHOW COLUMNS FROM timetables LIKE 'slot_date'");
    if (slotDateCol.length === 0) {
      await db.query('ALTER TABLE timetables ADD COLUMN slot_date DATE NULL AFTER teacher_id');
      await db.query('UPDATE timetables SET slot_date = CURDATE() WHERE slot_date IS NULL');
      await db.query('ALTER TABLE timetables MODIFY slot_date DATE NOT NULL');
      try {
        await db.query(
          'ALTER TABLE timetables MODIFY day_of_week ENUM(\'Monday\',\'Tuesday\',\'Wednesday\',\'Thursday\',\'Friday\',\'Saturday\',\'Sunday\') NULL'
        );
      } catch (e) {
        console.log('day_of_week nullable:', e.message);
      }
      console.log('Added slot_date to timetables');
    }

    console.log('Migration completed successfully.');
  } catch (error) {
    console.error('Migration failed:', error.message);
    process.exit(1);
  }
  process.exit(0);
}

migrate();
