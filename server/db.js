const { Pool } = require('pg');

// Supabase Postgres connection (Dashboard -> Project Settings -> Database -> Connection string)
const pool = new Pool({
  connectionString: process.env.SUPABASE_DB_URL,
  ssl: { rejectUnauthorized: false },
  max: 10,
});

// Column types: t text, i int, f float, b bool, d date, j json, u uuid, a array
const T = (cols) => cols;
const TABLES = {
  users: T({ role: 't', bio: 't', teacherModules: 'a', name: 't', email: 't', phone: 't', entryLevel: 't', alYear: 'i', province: 't', district: 't', school: 't', image: 't', gender: 't', password: 't', indexNumber: 't', verified: 'b', code: 't', codePurpose: 't', codeExpires: 'd', blocked: 'b' }),
  options: T({ type: 't', value: 't', parent: 't' }),
  categories: T({ name: 't' }),
  papers: T({ title: 't', level: 't', category: 'u', alYear: 'i', description: 't', file: 't', appliedFile: 't', pureFile: 't', markingScheme: 't', appliedMarkingScheme: 't', pureMarkingScheme: 't' }),
  materials: T({ teacherId: 'u', assignmentId: 'u', entryLevel: 't', title: 't', kind: 't', alYear: 'i', description: 't', file: 't' }),
  courses: T({ title: 't', level: 't', description: 't', image: 't', isFree: 'b', price: 't', duration: 't', alYear: 'i', materials: 'j', videos: 'j', enrolled: 'a' }),
  course_progress: T({ userId: 'u', courseId: 'u', videos: 'j' }),
  slides: T({ video: 't', title: 't', subtitle: 't', image: 't', order: 'i' }),
  mobile_slides: T({ video: 't', image: 't', title: 't', subtitle: 't', order: 'i' }),
  promos: T({ image: 't', title: 't', link: 't', order: 'i' }),
  social_links: T({ platform: 't', url: 't', label: 't', order: 'i' }),
  site_settings: T({ aboutInstitute: 't', whatsappGroups: 'j', name: 't', tagline: 't', logo: 't', phone: 't', whatsapp: 't', email: 't', address: 't' }),
  rank_settings: T({ theory: 'f', revision: 'f' }),
  teaching_assignments: T({ teacherId: 'u', name: 't', subject: 't', level: 't', image: 't' }),
  teachers: T({ name: 't', title: 't', tagline: 't', image: 't', bio: 't', experience: 't', students: 't', qualifications: 'a', achievements: 'a', phone: 't', whatsapp: 't', email: 't', facebook: 't', youtube: 't' }),
  schedules: T({ teacherId: 'u', assignmentId: 'u', entryLevel: 't', title: 't', description: 't', image: 't', alYear: 'i', date: 'd', time: 't', zoomLink: 't', recordingLink: 't', text: 't', attachments: 'j' }),
  access: T({ scope: 't', userId: 'u', alYear: 'i', month: 't', expiresAt: 'd', grantedBy: 't' }),
  logs: T({ userId: 'u', userName: 't', action: 't', entity: 't', detail: 't' }),
  messages: T({ name: 't', email: 't', phone: 't', message: 't' }),
  written_papers: T({ title: 't', kind: 't', description: 't', alYear: 'i', applied: 'j', pure: 'j', publishAt: 'd' }),
  submissions: T({ paper: 'u', student: 'u', part: 't', startedAt: 'd', files: 'a', submittedAt: 'd', late: 'b', marks: 'f', markedAt: 'd' }),
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v) => typeof v === 'string' && UUID.test(v);
const withId = (r) => (r ? { ...r, _id: r.id } : r);

const q = async (text, params = []) => (await pool.query(text, params)).rows;
const q1 = async (text, params = []) => (await q(text, params))[0] || null;

// Convert a JS value to what Postgres expects for the column type
function coerce(type, v) {
  if (v === undefined) return undefined;
  if (v === null || v === '') return type === 't' ? (v === '' ? '' : null) : null;
  switch (type) {
    case 'i': { const n = Number(v); return Number.isFinite(n) ? Math.trunc(n) : null; }
    case 'f': { const n = Number(v); return Number.isFinite(n) ? n : null; }
    case 'b': return v === true || v === 'true';
    case 'd': { const d = new Date(v); return isNaN(d) ? null : d; }
    case 'j': return JSON.stringify(v);
    case 'u': { const id = typeof v === 'object' ? (v.id || v._id) : v; return isUuid(String(id)) ? String(id) : null; }
    case 'a': return Array.isArray(v) ? v : [];
    default: return String(v);
  }
}

// Only whitelisted column names are ever put into SQL
function clean(table, data) {
  const cols = TABLES[table];
  const out = {};
  for (const k of Object.keys(data || {})) {
    if (!(k in cols)) continue;
    const v = coerce(cols[k], data[k]);
    if (v !== undefined) out[k] = v;
  }
  return out;
}

const qi = (k) => `"${k}"`;

async function insert(table, data) {
  const d = clean(table, data);
  const keys = Object.keys(d);
  const sql = keys.length
    ? `insert into ${table} (${keys.map(qi).join(',')}) values (${keys.map((_, i) => `$${i + 1}${TABLES[table][keys[i]] === 'j' ? '::jsonb' : ''}`).join(',')}) returning *`
    : `insert into ${table} default values returning *`;
  return withId(await q1(sql, keys.map((k) => d[k])));
}

async function update(table, id, data, extraWhere = '', extraParams = []) {
  if (!isUuid(id) && table !== 'teachers' && table !== 'site_settings' && table !== 'rank_settings') return null;
  const d = clean(table, data);
  const keys = Object.keys(d);
  if (!keys.length) return findById(table, id);
  const sets = keys.map((k, i) => `${qi(k)} = $${i + 1}${TABLES[table][k] === 'j' ? '::jsonb' : ''}`);
  const params = [...keys.map((k) => d[k]), id, ...extraParams];
  const row = await q1(
    `update ${table} set ${sets.join(', ')}, "updatedAt" = now() where id = $${keys.length + 1} ${extraWhere} returning *`,
    params
  );
  return withId(row);
}

// insert-or-update a row with a fixed id (teacher / site settings / rank settings)
async function upsert(table, id, data) {
  const d = clean(table, data);
  const keys = Object.keys(d);
  const cols = ['id', ...keys].map(qi).join(',');
  const vals = ['$1', ...keys.map((k, i) => `$${i + 2}${TABLES[table][k] === 'j' ? '::jsonb' : ''}`)].join(',');
  const sets = keys.map((k) => `${qi(k)} = excluded.${qi(k)}`).concat('"updatedAt" = now()').join(', ');
  return withId(await q1(
    `insert into ${table} (${cols}) values (${vals}) on conflict (id) do update set ${sets} returning *`,
    [id, ...keys.map((k) => d[k])]
  ));
}

async function findById(table, id) {
  if (!isUuid(id) && !['teachers', 'site_settings', 'rank_settings'].includes(table)) return null;
  return withId(await q1(`select * from ${table} where id = $1`, [id]));
}

async function remove(table, id) {
  if (!isUuid(id)) return null;
  return withId(await q1(`delete from ${table} where id = $1 returning *`, [id]));
}

const rows = (list) => list.map(withId);

module.exports = { pool, q, q1, insert, update, upsert, findById, remove, withId, rows, isUuid, TABLES, clean };
