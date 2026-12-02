require('dotenv').config();
require('express-async-errors');
const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || true }));
app.use(express.json({ limit: '2mb' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/public', require('./routes/public'));
app.use('/api/teacher', require('./routes/teacher'));
app.use('/api/student', require('./routes/student'));
app.use('/api/admin', require('./routes/admin'));
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use((err, req, res, next) => {
  if (err.code === '23503') return res.status(409).json({ message: 'This record is used by existing class content. Update the related content first.' });
  console.error(err);
  res.status(err.status || (err.name === 'MulterError' ? 400 : 500)).json({ message: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;
(async () => {
  for (const k of ['SUPABASE_DB_URL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'JWT_SECRET']) {
    if (!process.env[k]) { console.error(`Missing ${k} in server/.env`); process.exit(1); }
  }
  try {
    await db.q('select 1');
    console.log('Supabase Postgres connected');
    await require('./seed')();
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  } catch (e) {
    console.error('Supabase connection failed:', e.message);
    console.error('Did you run supabase/schema.sql in the Supabase SQL Editor?');
    process.exit(1);
  }
})();
