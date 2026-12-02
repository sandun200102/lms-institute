const bcrypt = require('bcryptjs');
const db = require('./db');

const SL = {
  Western: ['Colombo', 'Gampaha', 'Kalutara'],
  Central: ['Kandy', 'Matale', 'Nuwara Eliya'],
  Southern: ['Galle', 'Matara', 'Hambantota'],
  Northern: ['Jaffna', 'Kilinochchi', 'Mannar', 'Mullaitivu', 'Vavuniya'],
  Eastern: ['Batticaloa', 'Ampara', 'Trincomalee'],
  'North Western': ['Kurunegala', 'Puttalam'],
  'North Central': ['Anuradhapura', 'Polonnaruwa'],
  Uva: ['Badulla', 'Monaragala'],
  Sabaragamuwa: ['Ratnapura', 'Kegalle'],
};

module.exports = async () => {
  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  if (!(await db.q1('select id from users where email = $1', [email]))) {
    await db.insert('users', {
      role: 'admin',
      name: process.env.ADMIN_NAME || 'Admin',
      email,
      password: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@12345', 10),
      verified: true,
    });
    console.log('Admin account created:', email);
  }

  if (!(await db.q1('select id from options limit 1'))) {
    const y = new Date().getFullYear();
    for (const v of [y, y + 1, y + 2]) await db.insert('options', { type: 'year', value: String(v) });
    for (const [p, ds] of Object.entries(SL)) {
      await db.insert('options', { type: 'province', value: p });
      for (const d of ds) await db.insert('options', { type: 'district', value: d, parent: p });
    }
  }

  if (!(await db.q1('select id from categories limit 1'))) {
    for (const name of ['Past Papers', 'Model Papers', 'Term Tests', 'Unit Tests', 'Short Notes']) await db.insert('categories', { name });
  }
};
