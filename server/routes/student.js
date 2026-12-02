const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { protect, safeUser } = require('../middleware');
const { getAccess, log } = require('../utils');

router.use(protect, (req, res, next) => {
  if (req.user.role !== 'student') return res.status(403).json({ message: 'Students only' });
  next();
});
router.use(require('./written').student); // Write Papers
router.use('/courses', require('./courses').student); // Video courses + MCQ

const classScope = '("alYear" = $1 or "alYear" is null) and ("entryLevel" = $2 or "entryLevel" is null)';
const classParams = (user) => [user.alYear, user.entryLevel || (user.alYear ? 'AL' : null)];

router.get('/dashboard', async (req, res) => {
  const u = req.user;
  const acc = await getAccess(u);
  const [counts, upcoming] = await Promise.all([
    db.q1(
      `select
         (select count(*)::int from schedules where ${classScope}) as schedules,
         (select count(*)::int from materials where ${classScope} and kind = 'note') as notes,
         (select count(*)::int from materials where ${classScope} and kind = 'material') as materials`,
      classParams(u)
    ),
    db.q(
      `select id, title, image, date, time from schedules
        where ${classScope} and date >= now() - interval '24 hours'
        order by date asc limit 4`,
      classParams(u)
    ),
  ]);
  const site = await db.findById('site_settings', 'site');
  res.json({
    whatsappGroupLink: site?.whatsappGroups?.[String(u.alYear)] || '',
    user: u,
    access: { active: !!acc, expiresAt: acc?.expiresAt || null },
    counts,
    upcoming: db.rows(upcoming),
  });
});

// ---- My marks: Write Paper marks + course quiz marks ----
router.get('/marks', async (req, res) => {
  const subs = await db.q(
    `select s.*, wp.title as "paperTitle", wp.applied, wp.pure
       from submissions s join written_papers wp on wp.id = s.paper
      where s.student = $1 and s.marks is not null
      order by s."markedAt" desc`,
    [req.user._id]
  );
  const papers = subs.map((s) => {
    const totalMarks = s[s.part]?.totalMarks || 100;
    return {
      _id: s.id, title: s.paperTitle, part: s.part, marks: s.marks, totalMarks,
      percent: Math.round((s.marks / totalMarks) * 100), markedAt: s.markedAt, submittedAt: s.submittedAt, late: !!s.late,
    };
  });

  const progs = await db.q('select * from course_progress where "userId" = $1', [req.user._id]);
  const courseDocs = progs.length ? db.rows(await db.q('select * from courses where id = any($1::uuid[])', [progs.map((p) => p.courseId)])) : [];
  const { state } = require('./courses');
  const courses = progs.map((p) => {
    const c = courseDocs.find((x) => String(x._id) === String(p.courseId));
    if (!c) return null;
    const s = state(c, p);
    return s.done ? { _id: c._id, title: c.title, done: s.done, count: s.count, completed: s.completed, score: s.score, total: s.total, percent: s.total ? Math.round((s.score / s.total) * 100) : null, updatedAt: p.updatedAt } : null;
  }).filter(Boolean).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  const avg = papers.length ? Math.round(papers.reduce((n, x) => n + x.percent, 0) / papers.length) : null;
  res.json({ papers, courses, average: avg });
});

router.get('/schedules', async (req, res) => {
  const acc = await getAccess(req.user);
  const list = await db.q(
    `select id, title, description, image, "alYear", "entryLevel", date, time,
            (coalesce("recordingLink", '') <> '') as "hasRecording",
            (select subject from teaching_assignments where id = schedules."assignmentId") as subject,
            (select name from users where id = schedules."teacherId") as "teacherName" from schedules
      where ${classScope} order by date desc nulls last`,
    classParams(req.user)
  );
  res.json({ locked: !acc, expiresAt: acc?.expiresAt || null, schedules: db.rows(list) });
});

router.get('/schedules/:id', async (req, res) => {
  const acc = await getAccess(req.user);
  if (!acc) return res.status(403).json({ message: 'Class fee not paid for this month. Please contact the admin.' });
  const s = db.isUuid(req.params.id) && await db.q1(
    `select * from schedules where ${classScope} and id = $3`,
    [...classParams(req.user), req.params.id]
  ).then(db.withId);
  if (!s) return res.status(404).json({ message: 'Class not found' });
  res.json(s);
});

router.get('/materials', async (req, res) => {
  const params = classParams(req.user);
  let sql = `select id, title, kind, description, file, "entryLevel", "alYear", "createdAt",
    (select subject from teaching_assignments where id = materials."assignmentId") as subject,
    (select name from users where id = materials."teacherId") as "teacherName"
    from materials where ${classScope}`;
  if (req.query.kind) { params.push(String(req.query.kind)); sql += ` and kind = $${params.length}`; }
  res.json(db.rows(await db.q(sql + ' order by "createdAt" desc', params)));
});

router.put('/profile', async (req, res) => {
  const allowed = ['name', 'phone', 'school', 'image', 'gender', 'province', 'district'];
  const patch = {};
  allowed.forEach((k) => { if (req.body[k] !== undefined) patch[k] = req.body[k]; });
  const u = await db.update('users', req.user._id, patch);
  await log(u, 'profile-update', 'Student', u.indexNumber || u.email);
  res.json(safeUser(u));
});

router.put('/password', async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;
  const u = await db.findById('users', req.user._id);
  if (!(await bcrypt.compare(currentPassword || '', u.password || ''))) return res.status(400).json({ message: 'Current password is incorrect' });
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ message: 'New password must be at least 6 characters' });
  if (newPassword !== confirmPassword) return res.status(400).json({ message: 'Passwords do not match' });
  await db.update('users', u._id, { password: await bcrypt.hash(newPassword, 10) });
  await log(u, 'password-change', 'Student', u.indexNumber || u.email);
  res.json({ message: 'Password updated' });
});

module.exports = router;
