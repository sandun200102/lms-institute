const express = require('express');
const db = require('../db');
const { protect } = require('../middleware');
const { upload, avatar, saveFile } = require('../upload');
const { log } = require('../utils');

const router = express.Router();
router.use(protect, (req, res, next) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ message: 'Teachers only' });
  next();
});

const permit = (module) => (req, res, next) => {
  if (!req.user.teacherModules.includes(module)) return res.status(403).json({ message: 'This module has not been enabled for your account' });
  next();
};
const ownAssignments = (teacherId) =>
  db.q('select id, subject, level from teaching_assignments where "teacherId" = $1 order by level, subject', [teacherId]);

router.get('/dashboard', async (req, res) => {
  res.json({ user: req.user, assignments: db.rows(await ownAssignments(req.user.id)) });
});

router.put('/profile', permit('profile'), async (req, res) => {
  const bio = typeof req.body.bio === 'string' ? req.body.bio.trim().slice(0, 4000) : '';
  const image = typeof req.body.image === 'string' ? req.body.image.trim().slice(0, 500) : '';
  const user = await db.update('users', req.user.id, { bio, image });
  res.json({ bio: user.bio, image: user.image });
});

for (const module of ['schedules', 'notes', 'materials', 'profile']) {
  router.post(`/${module}/upload`, permit(module), (module === 'profile' ? avatar : upload).single('file'), async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    res.json(await saveFile(req.file));
  });
}

const scheduleFields = ['title', 'description', 'image', 'alYear', 'date', 'time', 'zoomLink', 'recordingLink', 'text', 'attachments'];
const resourceFields = ['title', 'description', 'alYear', 'file'];

function classContent(module, table, editableFields, kind) {
  const route = express.Router();
  route.use(permit(module));
  const matching = kind ? ' and kind = $2' : '';
  const ownerParams = (req) => kind ? [req.user.id, kind] : [req.user.id];
  const from = `from ${table} where "teacherId" = $1${matching}`;

  route.get('/', async (req, res) => {
    res.json(db.rows(await db.q(`select * ${from} order by "createdAt" desc`, ownerParams(req))));
  });

  const save = async (req, res) => {
    const id = req.params.id;
    if (id && !db.isUuid(id)) return res.status(404).json({ message: 'Class content not found' });
    const { assignmentId } = req.body;
    if (!db.isUuid(assignmentId)) return res.status(400).json({ message: 'Select one of your classes' });
    const assignment = await db.q1('select level from teaching_assignments where id = $1 and "teacherId" = $2',
      [assignmentId, req.user.id]);
    if (!assignment) return res.status(403).json({ message: 'This class is not assigned to you' });
    const wanted = Object.fromEntries(editableFields.map((field) => [field, req.body[field] ?? null]));
    if (typeof wanted.title !== 'string' || !wanted.title.trim()) return res.status(400).json({ message: 'Enter a title' });
    if (kind && (typeof wanted.file !== 'string' || !/^https?:\/\//i.test(wanted.file))) {
      return res.status(400).json({ message: 'Upload a file or provide a valid file URL' });
    }
    for (const field of ['zoomLink', 'recordingLink', 'image']) {
      if (wanted[field] && (typeof wanted[field] !== 'string' || !/^https?:\/\//i.test(wanted[field]))) {
        return res.status(400).json({ message: 'Enter an HTTP or HTTPS URL' });
      }
    }
    if (wanted.alYear != null && (assignment.level !== 'AL' || !/^\d{4}$/.test(String(wanted.alYear)))) {
      return res.status(400).json({ message: 'Use an A/L year only for A/L classes' });
    }
    if (table === 'schedules') {
      const attachments = wanted.attachments ?? [];
      if (!Array.isArray(attachments) || attachments.length > 30 || attachments.some((item) =>
        !item || typeof item.url !== 'string' || !/^https?:\/\//i.test(item.url) ||
        typeof item.title !== 'string' || !['Notes', 'Paper', 'Material', 'Recording', 'Link'].includes(item.kind))) {
        return res.status(400).json({ message: 'Each class attachment needs a valid type and HTTP or HTTPS link' });
      }
      wanted.attachments = attachments;
    }
    const data = { ...wanted, title: wanted.title.trim(), entryLevel: assignment.level, assignmentId };
    let item;
    try {
      if (id) {
        const params = ownerParams(req);
        const offset = Object.keys(db.clean(table, data)).length + 2;
        const scope = `and "teacherId" = $${offset}${kind ? ` and kind = $${offset + 1}` : ''}`;
        item = await db.update(table, id, data, scope, params);
      } else {
        item = await db.insert(table, { ...data, teacherId: req.user.id, ...(kind && { kind }) });
      }
    } catch (error) {
      if (error.code === '23503') return res.status(409).json({ message: 'The class assignment changed. Reload and try again.' });
      throw error;
    }
    if (!item) return res.status(404).json({ message: 'Class content not found' });
    await log(req.user, id ? 'update' : 'create', module, item.title);
    res.status(id ? 200 : 201).json(item);
  };

  route.post('/', save);
  route.put('/:id', save);
  route.delete('/:id', async (req, res) => {
    if (!db.isUuid(req.params.id)) return res.status(404).json({ message: 'Class content not found' });
    const params = ownerParams(req);
    const item = await db.q1(`delete ${from} and id = $${params.length + 1} returning title`, [...params, req.params.id]);
    if (!item) return res.status(404).json({ message: 'Class content not found' });
    await log(req.user, 'delete', module, item.title);
    res.json({ ok: true });
  });
  return route;
}

router.use('/schedules', classContent('schedules', 'schedules', scheduleFields));
router.use('/notes', classContent('notes', 'materials', resourceFields, 'note'));
router.use('/materials', classContent('materials', 'materials', resourceFields, 'material'));

module.exports = router;
