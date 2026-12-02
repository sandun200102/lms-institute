const router = require('express').Router();
const db = require('../db');
const { isLevel } = require('../levels');
const crud = require('../crud');
const { protect, adminOnly, safeUser } = require('../middleware');
const { upload, saveFile, removeFiles } = require('../upload');
const { log, endOfMonth, monthToDate, studentHasAccess } = require('../utils');

router.use(protect, adminOnly);

const likeEsc = (s) => `%${String(s).replace(/[\\%_]/g, '\\$&')}%`;

// Upload any file -> Supabase Storage -> public URL
router.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  res.json(await saveFile(req.file));
});

// ---- Generic CRUD sections ----
const ORDER = '"order" asc, "createdAt" asc';
router.use('/categories', crud('categories', 'Paper Category', { order: 'name asc' }));
const paperCheck = (d) =>
  d.file || d.appliedFile || d.pureFile ? null : 'Upload at least one paper file (Applied or Pure)';
router.use('/papers', crud('papers', 'Paper', {
  alias: 'p',
  order: 'p."createdAt" desc',
  select: `select p.id, p.title, p.level, p."alYear", p.description, p.file, p."appliedFile", p."pureFile", p."markingScheme", p."appliedMarkingScheme", p."pureMarkingScheme", p."createdAt", p."updatedAt",
    case when c.id is null then null else jsonb_build_object('_id', c.id, 'id', c.id, 'name', c.name) end as category
    from papers p left join categories c on c.id = p.category`,
  check: paperCheck,
}));
router.use('/materials', crud('materials', 'Material'));
router.use('/courses', require('./courses').admin); // video courses + MCQ + progress
router.use('/socials', crud('social_links', 'Social Link', { order: ORDER, check: (d) => (!d.platform ? 'Select a platform' : !String(d.url || '').trim() ? 'Enter the link' : null) }));

router.use('/teacher-accounts', require('./teacherAccounts'));
router.use('/teaching-assignments', async (req, res, next) => {
  if (!['POST', 'PUT'].includes(req.method) || !req.body.teacherId) return next();
  const teacher = db.isUuid(req.body.teacherId) && await db.q1(
    "select name from users where id = $1 and role = 'teacher'", [req.body.teacherId]
  );
  if (!teacher) return res.status(400).json({ message: 'Select a teacher account' });
  req.body.name = teacher.name;
  next();
});
router.use('/teaching-assignments', crud('teaching_assignments', 'Teaching Assignment', {
  order: 'level, subject, name',
  check: ({ name, subject, level }) => {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 120) return 'Enter a teacher name (up to 120 characters)';
    if (typeof subject !== 'string' || !subject.trim() || subject.trim().length > 120) return 'Enter a subject (up to 120 characters)';
    if (!isLevel(level)) return 'Select a grade or exam level';
    return null;
  },
}));

// ---- Teacher profile (About Us / Home / navbar / dashboards) ----
const lines = (v) => (Array.isArray(v) ? v : String(v || '').split('\n')).map((x) => String(x).trim()).filter(Boolean).slice(0, 30);
router.get('/teacher', async (req, res) => res.json((await db.findById('teachers', 'teacher')) || {}));
router.put('/teacher', async (req, res) => {
  const b = req.body || {};
  if (!String(b.name || '').trim()) return res.status(400).json({ message: 'Teacher name is required' });
  const str = (k, max = 300) => String(b[k] || '').trim().slice(0, max);
  const doc = await db.upsert('teachers', 'teacher', {
    name: str('name', 120), title: str('title'), tagline: str('tagline'), image: str('image', 500), bio: str('bio', 4000),
    experience: str('experience', 40), students: str('students', 40),
    qualifications: lines(b.qualifications), achievements: lines(b.achievements),
    phone: str('phone', 40), whatsapp: str('whatsapp', 40), email: str('email', 120), facebook: str('facebook', 300), youtube: str('youtube', 300),
  });
  await log(req.user, 'update', 'Teacher Profile', doc.name);
  res.json(doc);
});
router.use('/mobile-slides', crud('mobile_slides', 'Mobile Hero Image', { order: ORDER, check: (d) => (d.image || d.video ? null : 'Upload an image or video') }));

// ---- Website name + logo (navbar, footer, dashboards, browser tab) ----
router.get('/site', async (req, res) => res.json((await db.findById('site_settings', 'site')) || {}));
router.put('/site', async (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim().slice(0, 60);
  if (!name) return res.status(400).json({ message: 'Website name is required' });
  const whatsappGroups = {};
  if (b.whatsappGroups !== undefined) {
    if (!b.whatsappGroups || typeof b.whatsappGroups !== 'object' || Array.isArray(b.whatsappGroups)) return res.status(400).json({ message: 'Invalid WhatsApp group settings' });
    for (const [year, value] of Object.entries(b.whatsappGroups)) {
      const url = String(value || '').trim();
      if (!/^\d{4}$/.test(year)) return res.status(400).json({ message: 'Enter a valid four-digit A/L year' });
      if (!url) continue;
      if (!/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+(?:\?[^\s]*)?$/.test(url) || url.length > 500) return res.status(400).json({ message: `Enter a valid WhatsApp group invite link for A/L ${year}` });
      whatsappGroups[year] = url;
    }
  }
  const doc = await db.upsert('site_settings', 'site', {
    ...(b.aboutInstitute !== undefined ? { aboutInstitute: String(b.aboutInstitute || '').trim().slice(0, 4000) } : {}),
    ...(b.whatsappGroups !== undefined ? { whatsappGroups } : {}),
    name,
    tagline: String(b.tagline || '').trim().slice(0, 80),
    logo: String(b.logo || '').trim().slice(0, 500),
    phone: String(b.phone || '').trim().slice(0, 40),
    whatsapp: String(b.whatsapp || '').trim().slice(0, 40),
    email: String(b.email || '').trim().slice(0, 120),
    address: String(b.address || '').trim().slice(0, 200),
  });
  await log(req.user, 'update', 'Website Settings', doc.name);
  res.json(doc);
});
router.use('/promos', crud('promos', 'Hero Promo Slide', { order: ORDER, check: (d) => (d.image || d.video ? null : 'Upload an image or video') }));
router.use('/slides', crud('slides', 'Hero Slide', { order: ORDER }));
router.use('/schedules', crud('schedules', 'Class Schedule', {
  order: 'date desc nulls last',
  check: ({ entryLevel, alYear }) => {
    if (entryLevel != null && !isLevel(entryLevel)) return 'Select a valid grade or exam level';
    if (alYear && entryLevel && entryLevel !== 'AL') return 'Clear the A/L year when selecting a different level';
    return null;
  },
}));
router.use('/messages', crud('messages', 'Message'));
router.use(require('./written').admin); // Write Papers + submissions / marks

// ---- Options (A/L year, province, district) ----
router.get('/options', async (req, res) => res.json(db.rows(await db.q('select * from options order by type asc, value asc'))));
router.post('/options', async (req, res) => {
  const { type, value, parent } = req.body;
  if (!type || !String(value || '').trim()) return res.status(400).json({ message: 'Value is required' });
  if (!['year', 'province', 'district'].includes(type)) return res.status(400).json({ message: 'Invalid type' });
  if (type === 'district' && !parent) return res.status(400).json({ message: 'Select a province' });
  try {
    const o = await db.insert('options', { type, value: String(value).trim(), parent: type === 'district' ? parent : null });
    await log(req.user, 'create', 'Option', `${type}: ${o.value}`);
    res.json(o);
  } catch (e) {
    if (e.code === '23505') return res.status(400).json({ message: 'Already exists' });
    throw e;
  }
});
router.delete('/options/:id', async (req, res) => {
  const o = await db.remove('options', req.params.id);
  if (o) await log(req.user, 'delete', 'Option', `${o.type}: ${o.value}`);
  res.json({ ok: true });
});

// ---- Students ----
const withAccess = async (users) => {
  const accs = await db.q('select * from access where "expiresAt" > now()');
  return users.map((u) => ({ ...safeUser(u), hasAccess: studentHasAccess(u, accs) }));
};

router.get('/students', async (req, res) => {
  const { q, entryLevel, alYear, province, district, verified } = req.query;
  const where = [`role = 'student'`];
  const p = [];
  const add = (sql, v) => { p.push(v); where.push(sql.replace('?', `$${p.length}`)); };
  if (isLevel(entryLevel)) add('"entryLevel" = ?', entryLevel);
  if (alYear) add('"alYear" = ?', Number(alYear));
  if (province) add('province = ?', province);
  if (district) add('district = ?', district);
  if (verified) add('verified = ?', verified === 'true');
  if (q) {
    p.push(likeEsc(q));
    const n = `$${p.length}`;
    where.push(`(name ilike ${n} or email ilike ${n} or "indexNumber" ilike ${n} or phone ilike ${n} or school ilike ${n})`);
  }
  const users = db.rows(await db.q(`select * from users where ${where.join(' and ')} order by "createdAt" desc`, p));
  res.json(await withAccess(users));
});

router.put('/students/:id', async (req, res) => {
  const allowed = ['name', 'phone', 'school', 'gender', 'province', 'district', 'alYear', 'image', 'blocked'];
  const cur = await db.findById('users', req.params.id);
  if (!cur || cur.role !== 'student') return res.status(404).json({ message: 'Student not found' });
  const patch = {};
  allowed.forEach((k) => { if (req.body[k] !== undefined) patch[k] = req.body[k]; });
  if (cur.entryLevel && cur.entryLevel !== 'AL') delete patch.alYear;
  const u = await db.update('users', cur._id, patch);
  await log(req.user, req.body.blocked !== undefined ? (u.blocked ? 'block' : 'unblock') : 'update', 'Student', `${u.indexNumber || ''} ${u.name}`);
  res.json({ ok: true });
});

router.delete('/students/:id', async (req, res) => {
  const cur = await db.findById('users', req.params.id);
  if (cur && cur.role === 'student') {
    // answer files live in Supabase Storage – delete them too (DB rows go via ON DELETE CASCADE)
    const subs = await db.q('select files from submissions where student = $1', [cur._id]);
    await removeFiles(subs.flatMap((s) => s.files));
    await db.remove('users', cur._id);
    await log(req.user, 'delete', 'Student', `${cur.indexNumber || ''} ${cur.name}`);
  }
  res.json({ ok: true });
});

// ---- Class fee access (auto-expires at the end of the month) ----
router.get('/access', async (req, res) => {
  const list = await db.q(
    `select a.*, case when u.id is null then null
              else jsonb_build_object('_id', u.id, 'name', u.name, 'indexNumber', u."indexNumber", 'email', u.email) end as "user"
       from access a left join users u on u.id = a."userId"
      order by a."createdAt" desc limit 300`
  );
  res.json(db.rows(list).map(({ userId, ...a }) => a));
});

router.post('/access', async (req, res) => {
  const { scope, userId, alYear, month } = req.body;
  if (!['student', 'year', 'all'].includes(scope)) return res.status(400).json({ message: 'Invalid scope' });
  if (scope === 'student' && !db.isUuid(String(userId || ''))) return res.status(400).json({ message: 'Select a student' });
  if (scope === 'year' && !alYear) return res.status(400).json({ message: 'Select an A/L year' });
  const expiresAt = endOfMonth(monthToDate(month));
  if (expiresAt < new Date()) return res.status(400).json({ message: 'That month has already ended' });

  const doc = await db.insert('access', {
    scope,
    userId: scope === 'student' ? userId : null,
    alYear: scope === 'year' ? Number(alYear) : null,
    month: month || new Date().toISOString().slice(0, 7),
    expiresAt,
    grantedBy: req.user.name,
  });
  const target = scope === 'all' ? 'All students' : scope === 'year' ? `A/L ${alYear} students` : `Student ${userId}`;
  await log(req.user, 'grant-access', 'Class Access', `${target} until ${expiresAt.toISOString().slice(0, 10)}`);
  res.json(doc);
});

router.delete('/access/:id', async (req, res) => {
  await db.remove('access', req.params.id);
  await log(req.user, 'revoke-access', 'Class Access', req.params.id);
  res.json({ ok: true });
});

// ---- Stats / Reports / History ----
router.get('/stats', async (req, res) => {
  const c = await db.q1(`select
    (select count(*)::int from users where role = 'student') as students,
    (select count(*)::int from users where role = 'student' and verified = true) as verified,
    (select count(*)::int from papers) as papers,
    (select count(*)::int from courses) as courses,
    (select count(*)::int from schedules) as schedules,
    (select count(*)::int from messages) as messages`);
  const [recent, accs, all] = await Promise.all([
    db.q(`select id, name, "indexNumber", "alYear", "createdAt" from users where role = 'student' and verified = true order by "createdAt" desc limit 6`),
    db.q('select * from access where "expiresAt" > now()'),
    db.q(`select id, "alYear" from users where role = 'student' and verified = true`),
  ]);
  const withAcc = all.filter((u) => studentHasAccess(u, accs)).length;
  res.json({ ...c, withAccess: withAcc, recent: db.rows(recent) });
});

const group = (arr, k) =>
  Object.entries(arr.reduce((o, x) => { const v = x[k] || 'N/A'; o[v] = (o[v] || 0) + 1; return o; }, {}))
    .map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

router.get('/reports', async (req, res) => {
  const students = db.rows(await db.q(`select * from users where role = 'student' and verified = true`));
  const accs = await db.q('select * from access where "expiresAt" > now()');
  const paid = students.filter((u) => studentHasAccess(u, accs)).length;

  const months = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: d.toISOString().slice(0, 7), name: d.toLocaleString('en', { month: 'short', year: '2-digit' }), count: 0 });
  }
  students.forEach((u) => {
    const d = new Date(u.createdAt);
    const k = new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 7);
    const mo = months.find((x) => x.key === k);
    if (mo) mo.count++;
  });

  const t = await db.q1(`select
    (select count(*)::int from papers) as papers, (select count(*)::int from materials) as materials,
    (select count(*)::int from courses) as courses, (select count(*)::int from schedules) as schedules,
    (select count(*)::int from messages) as messages`);

  res.json({
    totals: { students: students.length, paid, unpaid: students.length - paid, ...t },
    byYear: group(students, 'alYear'),
    byProvince: group(students, 'province'),
    byDistrict: group(students, 'district').slice(0, 12),
    byGender: group(students, 'gender'),
    signups: months,
  });
});

router.get('/logs', async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 300, 1000);
  const rows = req.query.entity
    ? await db.q('select * from logs where entity = $1 order by "createdAt" desc limit $2', [String(req.query.entity), limit])
    : await db.q('select * from logs order by "createdAt" desc limit $1', [limit]);
  res.json(db.rows(rows).map(({ userId, ...l }) => ({ ...l, user: userId })));
});

module.exports = router;
