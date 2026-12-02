const router = require('express').Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('../db');
const { sign, log, sendMail, template } = require('../utils');
const { protect, safeUser } = require('../middleware');
const { isLevel } = require('../levels');
const { avatar, saveFile } = require('../upload');

const hash = (c) => crypto.createHash('sha256').update(String(c)).digest('hex');
const publicUser = safeUser;

async function issueCode(user, purpose) {
  const code = String(crypto.randomInt(100000, 1000000));
  await db.update('users', user._id, { code: hash(code), codePurpose: purpose, codeExpires: new Date(Date.now() + 15 * 60 * 1000) });
  const isVerify = purpose === 'verify';
  await sendMail(
    user.email,
    isVerify ? 'Your email verification code' : 'Your password change code',
    template(
      isVerify ? 'Verify your email' : 'Change your password',
      `<p>Hi ${user.name || ''},</p>
       <p>${isVerify ? 'Use this code to verify your email and finish signing up' : 'Use this code to change your password'}:</p>
       <div style="font-size:34px;letter-spacing:8px;font-weight:bold;background:#eef2ff;color:#3730a3;padding:16px;text-align:center;border-radius:12px">${code}</div>
       <p style="color:#6b7280;font-size:13px">This code expires in 15 minutes. If you did not request it, ignore this email.</p>`
    )
  );
}

router.post('/upload-avatar', (req, res) => {
  avatar.single('file')(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: 'No file' });
    try { res.json(await saveFile(req.file)); }
    catch (e) { res.status(e.status || 500).json({ message: e.message }); }
  });
});

router.post('/signup', async (req, res) => {
  const { entryLevel, alYear, name, email, phone, province, district, school, image, gender, password, confirmPassword } = req.body;
  if (![name, email, phone, province, district, school, gender, password].every(Boolean))
    return res.status(400).json({ message: 'Please fill all required fields' });
  if (password !== confirmPassword) return res.status(400).json({ message: 'Passwords do not match' });
  if (String(password).length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

  if (!isLevel(entryLevel)) return res.status(400).json({ message: 'Select a grade or exam level' });
  if (entryLevel === 'AL') {
    const year = /^\d{4}$/.test(String(alYear)) && await db.q1(
      "select value from options where type = 'year' and value = $1", [String(alYear)]
    );
    if (!year) return res.status(400).json({ message: 'Select an available A/L year' });
  }

  const mail = String(email).toLowerCase().trim();
  let u = await db.q1('select * from users where email = $1', [mail]).then(db.withId);
  if (u && u.verified) return res.status(400).json({ message: 'This email is already registered' });

  const data = {
    entryLevel, alYear: entryLevel === 'AL' ? Number(alYear) : null, name: name.trim(), email: mail, phone, province, district,
    school, image, gender, code: null, codePurpose: null, codeExpires: null, role: 'student', password: await bcrypt.hash(password, 10),
  };
  u = u ? await db.update('users', u._id, data, 'and verified = false') : await db.insert('users', data);
  if (!u) return res.status(400).json({ message: 'This email is already registered' });
  await issueCode(u, 'verify');
  res.json({ message: 'Verification code sent to your email', email: u.email });
});

router.post('/resend', async (req, res) => {
  const u = await db.q1('select * from users where email = $1', [String(req.body.email || '').toLowerCase()]).then(db.withId);
  if (u && !u.verified) await issueCode(u, 'verify');
  res.json({ message: 'If the account exists, a new code has been sent' });
});

router.post('/verify', async (req, res) => {
  const { email, code } = req.body;
  let u = await db.q1('select * from users where email = $1', [String(email || '').toLowerCase()]).then(db.withId);
  if (!u || u.codePurpose !== 'verify' || !u.codeExpires || u.codeExpires < new Date() || u.code !== hash(code || ''))
    return res.status(400).json({ message: 'Invalid or expired code' });

  u = await db.q1(`
    with eligible as (
      select id, case when "entryLevel" = 'AL' or "entryLevel" is null
        then 'AL' || "alYear" else "entryLevel" end as prefix
      from users where id = $1 and verified = false
        and code = $2 and "codePurpose" = 'verify' and "codeExpires" > now()
      for update
    ), allocated as (
      insert into counters (id, seq)
      select prefix, 1 from eligible where prefix is not null
      on conflict (id) do update set seq = counters.seq + 1
      returning id, seq
    )
    update users set "indexNumber" = allocated.id || lpad(seq::text, greatest(5, length(seq::text)), '0'),
      verified = true, code = null, "codePurpose" = null, "codeExpires" = null, "updatedAt" = now()
    from eligible cross join allocated where users.id = eligible.id returning users.*
  `, [u._id, u.code]).then(db.withId);
  if (!u) return res.status(400).json({ message: 'Invalid or expired code' });

  try {
    await sendMail(
      u.email,
      `Welcome to ${process.env.SITE_NAME || 'Mathosophy'}!`,
      template(
        `Welcome, ${u.name}!`,
        `<p>Your account has been verified successfully.</p>
         <p>Your <b>Index Number</b>:</p>
         <div style="font-size:28px;font-weight:bold;background:#fef3c7;color:#92400e;padding:14px;text-align:center;border-radius:12px;letter-spacing:2px">${u.indexNumber}</div>
         <p>You can login using your email or this index number together with your password.</p>`
      )
    );
  } catch (e) { console.error('Welcome mail failed:', e.message); }

  await log(u, 'verify', 'Student', `Index ${u.indexNumber}`);
  res.json({ message: 'Email verified', indexNumber: u.indexNumber });
});

router.post('/login', async (req, res) => {
  const id = String(req.body.identifier || '').trim();
  const u = await db.q1('select * from users where email = $1 or "indexNumber" = $2 limit 1', [id.toLowerCase(), id.toUpperCase()]).then(db.withId);
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password || '')))
    return res.status(400).json({ message: 'Invalid email / index number or password' });
  if (!u.verified) return res.status(403).json({ message: 'Please verify your email first', needsVerify: true, email: u.email });
  if (u.blocked) return res.status(403).json({ message: 'Your account has been blocked. Contact admin.' });
  await log(u, 'login', u.role === 'admin' ? 'Admin' : u.role === 'teacher' ? 'Teacher' : 'Student', u.indexNumber || u.email);
  res.json({ token: sign(u._id), user: publicUser(u) });
});

router.post('/forgot', async (req, res) => {
  const u = await db.q1('select * from users where email = $1 and verified = true', [String(req.body.email || '').toLowerCase()]).then(db.withId);
  if (u) await issueCode(u, 'reset');
  res.json({ message: 'If the email exists, a verification code has been sent' });
});

router.post('/reset', async (req, res) => {
  const { email, code, newPassword, confirmPassword } = req.body;
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (newPassword !== confirmPassword) return res.status(400).json({ message: 'Passwords do not match' });
  const u = await db.q1('select * from users where email = $1', [String(email || '').toLowerCase()]).then(db.withId);
  if (!u || u.codePurpose !== 'reset' || !u.codeExpires || u.codeExpires < new Date() || u.code !== hash(code || ''))
    return res.status(400).json({ message: 'Invalid or expired code' });
  await db.update('users', u._id, { password: await bcrypt.hash(newPassword, 10), code: null, codePurpose: null, codeExpires: null });
  await log(u, 'password-reset', 'Student', u.email);
  res.json({ message: 'Password changed. Please login.' });
});

router.get('/me', protect, (req, res) => res.json(req.user));

module.exports = router;
