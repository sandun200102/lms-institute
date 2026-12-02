require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('./db');
(async () => {
  for (const file of ['migration_ol_and_recording.sql', 'migration_marking_schemes.sql', 'migration_whatsapp_year_groups.sql', 'migration_hero_video.sql', 'migration_institute.sql', 'migration_teacher_dashboard.sql']) {
    await db.q(fs.readFileSync(path.join(__dirname, 'supabase', file), 'utf8'));
    console.log('Applied ' + file);
  }
})().then(() => process.exit(0)).catch((e) => { console.error(e.message); process.exit(1); });
