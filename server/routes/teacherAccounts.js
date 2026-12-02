const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { log } = require('../utils');
const modules = require('../teacherModules');

const fields = 'id, name, email, image, bio, blocked, "teacherModules"';
const listFields = fields.split(', ').map((field) => `u.${field}`).join(', ');
const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';

router.get('/', async (req, res) => {
  res.json(db.rows(await db.q(`select ${listFields},
    coalesce(a.assignments, '[]'::jsonb) as assignments
    from users u
    left join lateral (
      select jsonb_agg(jsonb_build_object('id', id, 'level', level, 'subject', subject)
        order by level, subject) as assignments from teaching_assignments where "teacherId" = u.id
    ) a on true where u.role = 'teacher' order by u.name, u.id`)));
});

async function save(req, res) {
  const id = req.params.id;
  if (id && !db.isUuid(id)) return res.status(404).json({ message: 'Teacher not found' });
  const { password, teacherModules } = req.body;
  const name = text(req.body.name, 120);
  const email = text(req.body.email, 254).toLowerCase();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a teacher name and valid email' });
  }
  if (!Array.isArray(teacherModules) || teacherModules.some((module) => !modules.includes(module))) {
    return res.status(400).json({ message: 'Select valid teacher modules' });
  }
  if ((!id || password !== '' && password !== undefined) &&
      (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72)) {
    return res.status(400).json({ message: 'Enter a password of at least 8 characters and at most 72 bytes' });
  }
  const values = [name, email, text(req.body.image, 500), text(req.body.bio, 4000),
    [...new Set(teacherModules)], req.body.blocked === true, password ? await bcrypt.hash(password, 10) : null];
  let teacher;
  try {
    teacher = id
      ? await db.q1(`update users set name=$1, email=$2, image=$3, bio=$4,
          "teacherModules"=$5, blocked=$6, password=coalesce($7,password), "updatedAt"=now()
          where id=$8 and role='teacher' returning ${fields}`, [...values, id])
      : await db.q1(`insert into users (name,email,image,bio,"teacherModules",blocked,password,role,verified)
          values ($1,$2,$3,$4,$5,$6,$7,'teacher',true) returning ${fields}`, values);
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'This email is already in use' });
    throw error;
  }
  if (!teacher) return res.status(404).json({ message: 'Teacher not found' });
  await log(req.user, id ? 'update' : 'create', 'Teacher Account', name);
  res.status(id ? 200 : 201).json(db.withId(teacher));
}

router.post('/', save);
router.put('/:id', save);
module.exports = router;
