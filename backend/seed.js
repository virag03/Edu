const bcrypt = require('bcryptjs');
const db = require('./config/database');

async function seedDatabase() {
  try {
    console.log('Clearing existing data...');
    await db.query('DELETE FROM homework_submissions');
    await db.query('DELETE FROM attendance');
    await db.query('DELETE FROM homework');
    await db.query('DELETE FROM timetables');
    await db.query('DELETE FROM announcements');
    await db.query('DELETE FROM enrollments');
    await db.query('DELETE FROM subjects');
    await db.query('DELETE FROM classes');
    await db.query('DELETE FROM profiles');
    await db.query('DELETE FROM users');

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('password123', salt);

    console.log('Seeding users...');
    const users = [
      { id: 1, email: 'admin_trial@demo.com', role: 'admin' },
      { id: 2, email: 'teacher_trial@demo.com', role: 'teacher' },
      { id: 3, email: 'teacher2@demo.com', role: 'teacher' },
      { id: 4, email: 'student_trial1@demo.com', role: 'student' },
      { id: 5, email: 'student_trial2@demo.com', role: 'student' },
    ];

    for (const u of users) {
      await db.query('INSERT INTO users (id, email, password_hash, role) VALUES (?, ?, ?, ?)', [
        u.id,
        u.email,
        passwordHash,
        u.role,
      ]);
    }

    const profiles = [
      { user_id: 1, first_name: 'Trial', last_name: 'Admin' },
      { user_id: 2, first_name: 'Trial', last_name: 'Teacher' },
      { user_id: 3, first_name: 'Walter', last_name: 'White' },
      { user_id: 4, first_name: 'Trial', last_name: 'Student One' },
      { user_id: 5, first_name: 'Trial', last_name: 'Student Two' },
    ];
    for (const p of profiles) {
      await db.query('INSERT INTO profiles (user_id, first_name, last_name) VALUES (?, ?, ?)', [
        p.user_id,
        p.first_name,
        p.last_name,
      ]);
    }

    console.log('Seeding classes (10th B, 8th A)...');
    await db.query('INSERT INTO classes (id, name, section, teacher_id) VALUES (?, ?, ?, ?)', [1, '10th', 'B', 2]);
    await db.query('INSERT INTO classes (id, name, section, teacher_id) VALUES (?, ?, ?, ?)', [2, '8th', 'A', 3]);

    await db.query('INSERT INTO subjects (id, name, class_id) VALUES (?, ?, ?)', [1, 'Mathematics', 1]);
    await db.query('INSERT INTO subjects (id, name, class_id) VALUES (?, ?, ?)', [2, 'Physics', 1]);
    await db.query('INSERT INTO subjects (id, name, class_id) VALUES (?, ?, ?)', [3, 'English', 1]);
    await db.query('INSERT INTO subjects (id, name, class_id) VALUES (?, ?, ?)', [4, 'Science', 2]);
    await db.query('INSERT INTO subjects (id, name, class_id) VALUES (?, ?, ?)', [5, 'Hindi', 2]);

    await db.query('INSERT INTO enrollments (student_id, class_id) VALUES (?, ?)', [4, 1]);
    await db.query('INSERT INTO enrollments (student_id, class_id) VALUES (?, ?)', [5, 2]);

    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const timetables = [
      { class_id: 1, subject_id: 1, teacher_id: 2, slot_date: today, day_of_week: 'Monday', start_time: '09:00:00', end_time: '10:00:00' },
      { class_id: 1, subject_id: 2, teacher_id: 2, slot_date: tomorrow, day_of_week: 'Tuesday', start_time: '10:00:00', end_time: '11:00:00' },
      { class_id: 2, subject_id: 4, teacher_id: 3, slot_date: today, day_of_week: 'Monday', start_time: '09:00:00', end_time: '10:00:00' },
    ];
    for (const t of timetables) {
      await db.query(
        'INSERT INTO timetables (class_id, subject_id, teacher_id, slot_date, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [t.class_id, t.subject_id, t.teacher_id, t.slot_date, t.day_of_week, t.start_time, t.end_time]
      );
    }

    await db.query(
      "INSERT INTO announcements (title, content, scope, target_role, created_by) VALUES (?, ?, 'school', 'all', ?)",
      ['Welcome to School App', 'All students and teachers — new academic year has started.', 1]
    );
    await db.query(
      "INSERT INTO announcements (title, content, scope, class_id, target_role, created_by) VALUES (?, ?, 'class', ?, 'student', ?)",
      ['10th B PTA Meeting', 'Parents meeting on Friday at 4 PM in room 12.', 1, 2]
    );

    const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    await db.query(
      'INSERT INTO homework (title, description, class_id, subject_id, teacher_id, due_date, attachment_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        'Algebra Practice',
        'Complete exercises 1-10 from chapter 4.',
        1,
        1,
        2,
        dueDate,
        null,
      ]
    );

    const dates = [-1, -2, -3].map((d) => {
      const dt = new Date();
      dt.setDate(dt.getDate() + d);
      return dt.toISOString().split('T')[0];
    });
    await db.query('INSERT INTO attendance (student_id, class_id, date, status) VALUES (?, ?, ?, ?)', [4, 1, dates[0], 'present']);
    await db.query('INSERT INTO attendance (student_id, class_id, date, status) VALUES (?, ?, ?, ?)', [4, 1, dates[1], 'absent']);
    await db.query('INSERT INTO attendance (student_id, class_id, date, status) VALUES (?, ?, ?, ?)', [5, 2, dates[0], 'present']);

    console.log('Seeding completed!');
    console.log('Password for all accounts: password123');
    console.log('  Admin (Trial):   admin_trial@demo.com');
    console.log('  Teacher (Trial): teacher_trial@demo.com (10th B)');
    console.log('  Student 1 (Trial): student_trial1@demo.com (10th B)');
    console.log('  Student 2 (Trial): student_trial2@demo.com (8th A)');
    console.log('New students: register at login screen and pick a class.');
  } catch (error) {
    console.error('Error seeding:', error);
  } finally {
    process.exit(0);
  }
}

seedDatabase();
