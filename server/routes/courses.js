const express = require('express');
const crypto = require('crypto');
const db = require('../db');
const { log } = require('../utils');

const getCourse = (id) => db.findById('courses', id);
const getProg = (userId, courseId) => db.q1('select * from course_progress where "userId" = $1 and "courseId" = $2', [userId, courseId]).then(db.withId);
const saveProg = (userId, courseId, videos) => db.q1(
  `insert into course_progress ("userId","courseId",videos) values ($1,$2,$3::jsonb)
   on conflict ("userId","courseId") do update set videos = excluded.videos, "updatedAt" = now() returning *`,
  [userId, courseId, JSON.stringify(videos)]
).then(db.withId);

// ---------- helpers ----------
const ytId = (input = '') => {
  const u = String(input).trim();
  if (/^[\w-]{11}$/.test(u)) return u;
  try {
    const x = new URL(u);
    const h = x.hostname.replace(/^(www|m)\./, '');
    let id = null;
    if (h === 'youtu.be') id = x.pathname.slice(1).split('/')[0];
    else if (h === 'youtube.com' || h === 'youtube-nocookie.com') {
      id = x.searchParams.get('v') || (x.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/) || [])[1];
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch { return null; }
};

// Validate + clean the admin form payload
function sanitize(b) {
  const title = String(b.title || '').trim();
  if (!title) return { error: 'Course name is required' };
  const isFree = b.isFree !== false && b.isFree !== 'false';
  if (!isFree && !String(b.price || '').trim()) return { error: 'Enter a price for a paid course' };

  const materials = (b.materials || []).filter((m) => m && m.url).map((m) => ({ title: String(m.title || 'Material').trim(), url: m.url }));

  const videos = [];
  for (const [i, v] of (b.videos || []).entries()) {
    const n = i + 1;
    const id = ytId(v.url || v.youtubeId);
    if (!id) return { error: `Video ${n}: invalid YouTube link` };
    if (!String(v.title || '').trim()) return { error: `Video ${n}: title is required` };
    const questions = [];
    for (const [j, q] of (v.questions || []).entries()) {
      const where = `Video ${n}, question ${j + 1}`;
      const question = String(q.question || '').trim();
      const image = String(q.image || '').trim();
      if (!question && !image) return { error: `${where}: enter question text or upload a question image` };
      const raw = (q.options || []).map((o) => String(o ?? '').trim());
      const correctText = raw[Number(q.correct)];
      const options = raw.filter(Boolean);
      if (options.length < 2) return { error: `${where}: add at least 2 answers` };
      if (!correctText) return { error: `${where}: select the correct answer` };
      questions.push({ _id: q._id || crypto.randomUUID(), question, image, options, correct: options.indexOf(correctText) });
    }
    // keep ids so student progress survives edits (new videos get a fresh id)
    const vid = { _id: v._id || crypto.randomUUID(), title: String(v.title).trim(), url: v.url, youtubeId: id, questions };
    videos.push(vid);
  }

  return {
    data: {
      title,
      level: b.level === 'ol' ? 'ol' : 'al',
      description: b.description || '',
      image: b.image || '',
      isFree,
      price: isFree ? '' : String(b.price).trim(),
      duration: b.duration || '',
      alYear: b.alYear ? Number(b.alYear) : null,
      materials,
      videos,
    },
  };
}

// Course completion is computed from the CURRENT videos, so editing a course never leaves stale flags
function state(course, prog) {
  const map = new Map((prog?.videos || []).map((p) => [String(p.videoId), p]));
  let score = 0, total = 0, done = 0, prevDone = true;
  const videos = course.videos.map((v) => {
    const p = map.get(String(v._id));
    const completed = !!p?.completedAt;
    const open = prevDone;
    prevDone = prevDone && completed;
    if (completed) { done++; score += p.score; total += p.total; }
    return { v, p, completed, open };
  });
  const completed = course.videos.length > 0 && done === course.videos.length;
  return { videos, done, count: course.videos.length, completed, score, total };
}

const isLocked = (c, u) => !c.isFree && !(c.enrolled || []).some((id) => String(id) === String(u._id));

// =====================================================================
// ADMIN  (mounted at /api/admin/courses – already behind protect+adminOnly)
// =====================================================================
const admin = express.Router();

admin.get('/', async (req, res) => res.json(db.rows(await db.q('select * from courses order by "createdAt" desc'))));
admin.get('/:id', async (req, res) => {
  const c = await getCourse(req.params.id);
  if (!c) return res.status(404).json({ message: 'Not found' });
  res.json(c);
});
admin.post('/', async (req, res) => {
  const { error, data } = sanitize(req.body);
  if (error) return res.status(400).json({ message: error });
  const c = await db.insert('courses', data);
  await log(req.user, 'create', 'Course', c.title);
  res.json(c);
});
admin.put('/:id', async (req, res) => {
  const { error, data } = sanitize(req.body);
  if (error) return res.status(400).json({ message: error });
  const c = await db.update('courses', req.params.id, data);
  if (!c) return res.status(404).json({ message: 'Not found' });
  await log(req.user, 'update', 'Course', c.title);
  res.json(c);
});
admin.delete('/:id', async (req, res) => {
  const c = await db.remove('courses', req.params.id); // course_progress rows are removed by ON DELETE CASCADE
  if (c) {
    await log(req.user, 'delete', 'Course', c.title);
  }
  res.json({ ok: true });
});

// Who can open a paid course
admin.get('/:id/enrolled', async (req, res) => {
  const c = await getCourse(req.params.id);
  if (!c) return res.status(404).json({ message: 'Not found' });
  const users = c.enrolled.length ? await db.q('select id, name, "indexNumber", "alYear" from users where id = any($1::uuid[])', [c.enrolled]) : [];
  res.json(db.rows(users));
});
admin.post('/:id/enroll', async (req, res) => {
  const { userId, alYear } = req.body;
  let ids = [];
  if (userId) ids = [userId];
  else if (alYear) ids = (await db.q(`select id from users where role = 'student' and "alYear" = $1`, [Number(alYear)])).map((u) => u.id);
  else return res.status(400).json({ message: 'Select a student or an A/L year' });
  if (userId && !db.isUuid(String(userId))) return res.status(400).json({ message: 'Invalid student' });
  if (!db.isUuid(req.params.id)) return res.status(404).json({ message: 'Not found' });
  const c = await db.q1(
    'update courses set enrolled = array(select distinct unnest(enrolled || $2::uuid[])), "updatedAt" = now() where id = $1 returning *',
    [req.params.id, ids]
  );
  if (!c) return res.status(404).json({ message: 'Not found' });
  await log(req.user, 'grant-access', 'Course', `${c.title}: ${userId ? 'student' : `A/L ${alYear}`}`);
  res.json({ ok: true, added: ids.length });
});
admin.delete('/:id/enroll/:userId', async (req, res) => {
  const c = db.isUuid(req.params.id) && db.isUuid(req.params.userId)
    ? await db.q1('update courses set enrolled = array_remove(enrolled, $2::uuid), "updatedAt" = now() where id = $1 returning *', [req.params.id, req.params.userId])
    : null;
  if (c) await log(req.user, 'revoke-access', 'Course', c.title);
  res.json({ ok: true });
});

// Student progress + marks for one course
admin.get('/:id/progress', async (req, res) => {
  const c = await getCourse(req.params.id);
  if (!c) return res.status(404).json({ message: 'Not found' });
  const list = await db.q(
    `select p.*, jsonb_build_object('_id', u.id, 'name', u.name, 'indexNumber', u."indexNumber", 'alYear', u."alYear") as "user"
       from course_progress p join users u on u.id = p."userId" where p."courseId" = $1`,
    [c._id]
  );
  res.json(list.map((p) => {
    const s = state(c, p);
    return { _id: p.id, user: p.user, done: s.done, count: s.count, completed: s.completed, score: s.score, total: s.total, updatedAt: p.updatedAt };
  }));
});

// =====================================================================
// PUBLIC  (/api/public/courses) – no videos / files / answers exposed
// =====================================================================
const pub = express.Router();
const card = (c) => ({
  _id: c._id, title: c.title, level: c.level || 'al', description: c.description, image: c.image, isFree: c.isFree,
  price: c.price, duration: c.duration, alYear: c.alYear, createdAt: c.createdAt,
  videoCount: (c.videos || []).length, materialCount: (c.materials || []).length,
});
// ?level=ol -> O/L courses; anything else -> A/L courses (the original behaviour)
pub.get('/', async (req, res) => {
  const allLevels = req.query.level === 'all';
  const sql = allLevels ? 'select * from courses order by "createdAt" desc' : 'select * from courses where level = $1 order by "createdAt" desc';
  const params = allLevels ? [] : [req.query.level === 'ol' ? 'ol' : 'al'];
  res.json(db.rows(await db.q(sql, params)).map(card));
});
pub.get('/:id', async (req, res) => {
  const c = await getCourse(req.params.id);
  if (!c) return res.status(404).json({ message: 'Course not found' });
  res.json({ ...card(c), videos: c.videos.map((v) => ({ _id: v._id, title: v.title, questionCount: v.questions.length })) });
});

// =====================================================================
// STUDENT  (/api/student/courses)
// =====================================================================
const student = express.Router();
const yearOk = (c, u) => !c.alYear || c.alYear === u.alYear;

student.get('/', async (req, res) => {
  const [courses, progs] = await Promise.all([
    db.q('select * from courses order by "createdAt" desc').then(db.rows),
    db.q('select * from course_progress where "userId" = $1', [req.user._id]),
  ]);
  const byCourse = new Map(progs.map((p) => [String(p.courseId), p]));
  res.json(courses.filter((c) => yearOk(c, req.user)).map((c) => {
    const s = state(c, byCourse.get(String(c._id)));
    return { ...card(c), locked: isLocked(c, req.user), done: s.done, completed: s.completed, score: s.score, total: s.total };
  }));
});

student.get('/:id', async (req, res) => {
  const c = await getCourse(req.params.id);
  if (!c || !yearOk(c, req.user)) return res.status(404).json({ message: 'Course not found' });
  if (isLocked(c, req.user)) return res.status(403).json({ message: 'This is a paid course. Please contact the admin to get access.' });

  const prog = await getProg(req.user._id, c._id);
  const s = state(c, prog);
  res.json({
    ...card(c),
    materials: c.materials || [],
    progress: { done: s.done, count: s.count, completed: s.completed, score: s.score, total: s.total },
    videos: s.videos.map(({ v, p, completed, open }) => {
      const base = { _id: v._id, title: v.title, completed, locked: !open, questionCount: v.questions.length };
      if (!open) return base; // locked videos expose nothing (no YouTube id, no questions)
      return {
        ...base,
        youtubeId: v.youtubeId,
        watched: !!p?.watched || completed,
        // never send the correct answers before the student has submitted
        questions: v.questions.map((q) => ({ _id: q._id, question: q.question, image: q.image || '', options: q.options })),
        review: completed
          ? { score: p.score, total: p.total, results: v.questions.map((q, i) => ({ yours: p.answers?.[i] ?? null, correct: q.correct })) }
          : null,
      };
    }),
  });
});

// Loads course + progress doc and checks the video is unlocked
async function ctx(req, res) {
  const c = await getCourse(req.params.id);
  if (!c || !yearOk(c, req.user)) { res.status(404).json({ message: 'Course not found' }); return null; }
  if (isLocked(c, req.user)) { res.status(403).json({ message: 'Paid course – access required' }); return null; }
  const prog = (await getProg(req.user._id, c._id)) || { videos: [] };
  const s = state(c, prog);
  const idx = c.videos.findIndex((v) => String(v._id) === req.params.videoId);
  if (idx < 0) { res.status(404).json({ message: 'Video not found' }); return null; }
  if (!s.videos[idx].open) { res.status(403).json({ message: 'Finish the previous video first' }); return null; }
  let entry = prog.videos.find((p) => String(p.videoId) === req.params.videoId);
  if (!entry) { entry = { videoId: req.params.videoId, watched: false, answers: [], score: 0, total: 0 }; prog.videos.push(entry); }
  return { c, video: c.videos[idx], prog, entry };
}

const summary = (c, prog) => { const s = state(c, prog); return { courseCompleted: s.completed, courseScore: s.score, courseTotal: s.total, done: s.done, count: s.count }; };

// Called when the video reaches its end – unlocks the MCQ
student.post('/:id/videos/:videoId/watched', async (req, res) => {
  const x = await ctx(req, res);
  if (!x) return;
  x.entry.watched = true;
  if (!x.video.questions.length && !x.entry.completedAt) x.entry.completedAt = new Date(); // no quiz → watching completes it
  x.prog = await saveProg(req.user._id, x.c._id, x.prog.videos);
  res.json({ ok: true, ...summary(x.c, x.prog) });
});

// Auto-marking
student.post('/:id/videos/:videoId/submit', async (req, res) => {
  const x = await ctx(req, res);
  if (!x) return;
  if (!x.entry.watched && !x.entry.completedAt) return res.status(400).json({ message: 'Please watch the video first' });
  const answers = Array.isArray(req.body.answers) ? req.body.answers.map((a) => (Number.isInteger(a) ? a : -1)) : [];
  const qs = x.video.questions;
  if (answers.length !== qs.length || answers.some((a) => a < 0)) return res.status(400).json({ message: 'Please answer every question' });

  const results = qs.map((q, i) => ({ yours: answers[i], correct: q.correct }));
  const score = results.filter((r) => r.yours === r.correct).length;
  x.entry.answers = answers;
  x.entry.score = score;
  x.entry.total = qs.length;
  x.entry.watched = true;
  x.entry.completedAt = x.entry.completedAt || new Date();
  x.prog = await saveProg(req.user._id, x.c._id, x.prog.videos);
  res.json({ score, total: qs.length, results, ...summary(x.c, x.prog) });
});

module.exports = { admin, pub, student, state, _test: { ytId, sanitize, state } };
