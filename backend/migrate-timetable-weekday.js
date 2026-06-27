const db = require('./config/database');

async function migrate() {
  console.log('Starting timetable weekday migration...');

  try {
    // Step 1: Backfill day_of_week for existing rows that have slot_date but no day_of_week
    console.log('Step 1: Backfilling day_of_week from slot_date for existing rows...');
    await db.query(`
      UPDATE timetables
      SET day_of_week = DAYNAME(slot_date)
      WHERE slot_date IS NOT NULL AND (day_of_week IS NULL OR day_of_week = '')
    `);
    console.log('  Done.');

    // Step 2: Make slot_date nullable
    console.log('Step 2: Making slot_date nullable...');
    await db.query(`ALTER TABLE timetables MODIFY COLUMN slot_date DATE NULL`);
    console.log('  Done.');

    // Step 3: Make day_of_week NOT NULL (all rows now have a value)
    console.log('Step 3: Making day_of_week NOT NULL...');
    await db.query(`
      ALTER TABLE timetables MODIFY COLUMN day_of_week
        ENUM('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday') NOT NULL
    `);
    console.log('  Done.');

    console.log('\nMigration complete! Timetable is now weekday-based.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error.message);
    process.exit(1);
  }
}

migrate();
