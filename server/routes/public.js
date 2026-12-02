const router = require('express').Router();
const db = require('../db');

router.get('/options', async (req, res) => {
  const o = await db.q('select * from options order by value asc');
  res.json({
    years: o.filter((x) => x.type === 'year').map((x) => x.value).sort((a, b) => a - b),
    provinces: o.filter((x) => x.type === 'province').map((x) => x.value),
    districts: o.filter((x) => x.type === 'district').map((x) => ({ value: x.value, province: x.parent })),
  });
});

const list = (table, order) => async (req, res) => res.json(db.rows(await db.q(`select * from ${table} order by ${order}`)));
router.get('/socials', list('social_links', '"order" asc, "createdAt" asc'));
router.get('/promos', list('promos', '"order" asc, "createdAt" asc'));
router.get('/mobile-slides', list('mobile_slides', '"order" asc, "createdAt" asc'));
router.get('/slides', list('slides', '"order" asc, "createdAt" asc'));
router.get('/categories', list('categories', 'name asc'));
router.get('/teaching-assignments', async (req, res) => {
  res.json(db.rows(await db.q(`select a.id, coalesce(u.name, a.name) as name,
    coalesce(u.image, a.image) as image, a.subject, a.level
    from teaching_assignments a left join users u on u.id = a."teacherId"
    where a."teacherId" is null or (u.role = 'teacher' and not u.blocked)
    order by a.level, a.subject, name`)));
});
router.get('/teachers', async (req, res) => {
  const profiles = await db.q(`
    select u.id::text as id, u.name, u.image, u.bio,
      coalesce(a.assignments, '[]'::jsonb) as assignments
    from users u left join lateral (
      select jsonb_agg(jsonb_build_object('level', level, 'subject', subject) order by level, subject) as assignments
      from teaching_assignments where "teacherId" = u.id
    ) a on true where u.role = 'teacher' and not u.blocked
    union all
    select a.id::text, a.name, coalesce(nullif(a.image, ''), t.image), coalesce(t.bio, ''),
      jsonb_build_array(jsonb_build_object('level', a.level, 'subject', a.subject)) as assignments
    from teaching_assignments a left join teachers t on t.id = 'teacher' and lower(trim(t.name)) = lower(trim(a.name))
    where a."teacherId" is null
    union all
    select 'legacy-' || t.id, t.name, t.image, t.bio, '[]'::jsonb
    from teachers t where t.id = 'teacher' and nullif(trim(t.name), '') is not null
      and not exists (select 1 from users u where u.role = 'teacher' and lower(trim(u.name)) = lower(trim(t.name)))
      and not exists (select 1 from teaching_assignments a where lower(trim(a.name)) = lower(trim(t.name)))
    order by name, id
  `);
  res.json(profiles);
});
router.get('/teacher', async (req, res) => res.json((await db.findById('teachers', 'teacher')) || {}));
router.get('/site', async (req, res) => {
  const { whatsappGroups, ...site } = (await db.findById('site_settings', 'site')) || {};
  res.json(site);
});

// Numbers for the home page counter bar
router.get('/stats', async (req, res) => {
  // Count both A/L and O/L content. Older installations need no level migration here.
  const r = await db.q1(`select
    (select count(*) from users where role = 'student' and verified = true) as students,
    (select count(*) from courses) as courses,
    ((select count(*) from papers) + (select count(*) from materials where kind = 'note')) as papers,
    (select coalesce(sum(case when jsonb_typeof(videos) = 'array'
      then jsonb_array_length(videos) else 0 end), 0) from courses) as videos`);
  res.set('Cache-Control', 'no-store');
  res.json(Object.fromEntries(['students', 'courses', 'papers', 'videos'].map((key) => [key, Number(r?.[key] || 0)])));
});

router.use('/courses', require('./courses').pub);

router.get('/papers', async (req, res) => {
  const { category, alYear, q } = req.query;
  const where = [];
  const params = [];
  params.push(req.query.level === 'ol' ? 'ol' : 'al'); where.push(`p.level = $${params.length}`);
  if (category && db.isUuid(String(category))) { params.push(category); where.push(`p.category = $${params.length}`); }
  else if (category) return res.json([]);
  if (alYear) { params.push(Number(alYear)); where.push(`p."alYear" = $${params.length}`); }
  if (q) { params.push(`%${String(q).replace(/[\\%_]/g, '\\$&')}%`); where.push(`p.title ilike $${params.length}`); }
  res.json(db.rows(await db.q(`${PAPER_SELECT} ${where.length ? 'where ' + where.join(' and ') : ''} order by p."createdAt" desc`, params)));
});

const PAPER_SELECT = `select p.id, p.title, p.level, p."alYear", p.description, p.file, p."appliedFile", p."pureFile", p."markingScheme", p."appliedMarkingScheme", p."pureMarkingScheme", p."createdAt", p."updatedAt",
  case when c.id is null then null else jsonb_build_object('_id', c.id, 'id', c.id, 'name', c.name) end as category
  from papers p left join categories c on c.id = p.category`;

router.post('/contact', async (req, res) => {
  const { name, email, phone, message } = req.body;
  if (!name || !message) return res.status(400).json({ message: 'Name and message are required' });
  await db.insert('messages', { name, email, phone, message });
  res.json({ message: 'Thank you! We will contact you soon.' });
});

module.exports = router;
