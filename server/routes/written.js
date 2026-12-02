const express = require('express');
const db = require('../db');
const { answers, saveFile, removeFiles } = require('../upload');
const { log } = require('../utils');

const PARTS = ['applied', 'pure'];
const KINDS = ['theory', 'revision'];
const kindOf = (p) => (p?.kind === 'revision' ? 'revision' : 'theory'); // older papers have no kind -> theory
// After the timer ends the student still gets a few minutes to photograph / upload the answer sheets
const GRACE_MIN = Number(process.env.UPLOAD_GRACE_MIN || 15);
const mins = (n) => n * 60 * 1000;
// Submission time set by the admin for this paper part (falls back to the default for older papers)
const subMin = (p) => p.submissionMin || GRACE_MIN;
const httpErr = (status, message) => Object.assign(new Error(message), { status });

const rmFiles = (urls = []) => removeFiles(urls); // files live in Supabase Storage

// ======================================================================
// RANKING
// Every marked submission counts as a percentage (marks / total marks x 100).
// A student is only ranked for a paper type (Theory / Revision) when the number of papers they have done
// (marked) is at least the % of the published papers that the admin entered for that type.
// Ranked students are ordered by the AVERAGE of their percentages, inside the same A/L year
// (1,2,2,4 style – equal averages share a rank).
// ======================================================================
const r2 = (n) => Math.round(n * 100) / 100;
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const getPaper = (id) => db.findById('written_papers', id);
const pct100 = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0; };

const getRankSettings = async () => {
  const d = await db.findById('rank_settings', 'rank');
  return { theory: pct100(d?.theory), revision: pct100(d?.revision) };
};

async function buildRanking({ alYear, kind, part, paper, province, district, q, includeAll } = {}) {
  const settings = await getRankSettings();
  const now = new Date();
  let papers = db.rows(db.isUuid(String(paper || ''))
    ? await db.q('select * from written_papers where id = $1', [paper])
    : await db.q('select * from written_papers'));
  if (KINDS.includes(kind)) papers = papers.filter((p) => kindOf(p) === kind);
  const byId = new Map(papers.map((p) => [String(p._id), p]));
  const parts = PARTS.includes(part) ? [part] : PARTS;

  // how many papers (Applied / Pure parts) are published for a student of this A/L year
  const totalFor = (year, k) => papers
    .filter((p) => kindOf(p) === k && p.publishAt <= now && (p.alYear == null || Number(p.alYear) === Number(year)))
    .reduce((n, p) => n + parts.filter((pt) => p[pt]?.file).length, 0);

  const ids = [...byId.keys()];
  const subs = ids.length ? await db.q(
    `select s.*, jsonb_build_object('_id', u.id, 'name', u.name, 'indexNumber', u."indexNumber", 'alYear', u."alYear",
              'school', u.school, 'district', u.district, 'province', u.province, 'image', u.image, 'role', u.role, 'blocked', u.blocked) as student_doc
       from submissions s join users u on u.id = s.student
      where s.paper = any($1::uuid[]) and s.marks is not null and s."submittedAt" is not null
        ${PARTS.includes(part) ? 'and s.part = $2' : ''}`,
    PARTS.includes(part) ? [ids, part] : [ids]
  ) : [];

  const rx = q ? new RegExp(esc(q), 'i') : null;
  const groups = new Map(); // student id -> { student, kinds: { theory: [pct], revision: [pct] } }
  for (const s of subs) {
    const st = s.student_doc;
    const p = byId.get(String(s.paper));
    if (!st || !p || st.role === 'admin') continue;
    if (alYear && String(st.alYear) !== String(alYear)) continue;
    if (province && st.province !== province) continue;
    if (district && st.district !== district) continue;
    if (rx && !(rx.test(st.name || '') || rx.test(st.indexNumber || '') || rx.test(st.school || ''))) continue;
    const total = p[s.part]?.totalMarks || 100;
    const g = groups.get(String(st._id)) || { student: st, kinds: { theory: [], revision: [] } };
    g.kinds[kindOf(p)].push((s.marks / total) * 100);
    groups.set(String(st._id), g);
  }

  const avg = (a) => (a.length ? r2(a.reduce((x, y) => x + y, 0) / a.length) : null);
  const rows = [];
  for (const g of groups.values()) {
    const st = g.student;
    const row = {
      studentId: st._id, name: st.name, indexNumber: st.indexNumber, alYear: st.alYear,
      school: st.school, district: st.district, province: st.province, image: st.image,
    };
    const used = []; // percentages of the paper types the student qualifies for
    let all = [];
    for (const k of KINDS) {
      const pcts = g.kinds[k];
      const total = totalFor(st.alYear, k);
      const done = pcts.length;
      const percent = total ? r2((done / total) * 100) : 0;
      const ok = done >= 1 && percent + 1e-9 >= settings[k];
      row[`${k}Done`] = done; row[`${k}Total`] = total; row[`${k}Percent`] = percent;
      row[`${k}Qualified`] = ok; row[`${k}Average`] = avg(pcts);
      all = all.concat(pcts);
      if (ok) used.push(...pcts);
    }
    row.qualified = used.length > 0;
    row.papers = used.length ? used.length : all.length;
    row.average = avg(used.length ? used : all);
    if (row.qualified || includeAll) rows.push(row);
  }

  // rank inside each A/L year (only qualified students get a rank)
  const years = [...new Set(rows.map((r) => r.alYear))].sort((a, b) => (b || 0) - (a || 0));
  const out = [];
  for (const y of years) {
    const yr = rows.filter((r) => r.alYear === y);
    const ok = yr.filter((r) => r.qualified)
      .sort((a, b) => b.average - a.average || b.papers - a.papers || String(a.name).localeCompare(String(b.name)));
    ok.forEach((r, i) => {
      r.rank = i > 0 && r.average === ok[i - 1].average ? ok[i - 1].rank : i + 1;
      r.outOf = ok.length;
      out.push(r);
    });
    yr.filter((r) => !r.qualified).sort((a, b) => String(a.name).localeCompare(String(b.name)))
      .forEach((r) => { r.rank = null; r.outOf = ok.length; out.push(r); });
  }
  return { rows: out, settings, totalFor };
}

// ======================================================================
// ADMIN  (mounted inside routes/admin.js, already protected)
// ======================================================================
const admin = express.Router();

const cleanPart = (p) => {
  if (!p || !p.file) return undefined;
  const durationMin = Number(p.durationMin);
  if (!(durationMin >= 1)) throw httpErr(400, 'Enter the time duration (minutes) for each paper you upload');
  const hasSub = p.submissionMin !== undefined && p.submissionMin !== null && p.submissionMin !== '';
  if (hasSub && !(Number(p.submissionMin) >= 1)) throw httpErr(400, 'Enter the submission time (minutes) for each paper you upload');
  const submissionMin = hasSub ? Number(p.submissionMin) : GRACE_MIN;
  const totalMarks = Number(p.totalMarks) > 0 ? Number(p.totalMarks) : 100;
  return { file: p.file, markingScheme: p.markingScheme || null, durationMin, submissionMin, totalMarks };
};

const resolvePublishAt = (b, existing) => {
  if (b.publishMode === 'later') {
    const d = new Date(b.publishAt);
    if (isNaN(d)) throw httpErr(400, 'Select a valid date and time to publish');
    if (d <= new Date()) throw httpErr(400, 'The scheduled time must be in the future');
    return d;
  }
  if (b.publishMode === 'keep' && existing) return existing.publishAt;
  return new Date(); // schedule now
};

const readBody = (b, existing) => {
  if (!String(b.title || '').trim()) throw httpErr(400, 'Title is required');
  const applied = cleanPart(b.applied);
  const pure = cleanPart(b.pure);
  if (!applied && !pure) throw httpErr(400, 'Upload at least one paper (Applied or Pure)');
  return {
    title: String(b.title).trim(),
    kind: KINDS.includes(b.kind) ? b.kind : 'theory',
    description: b.description || '',
    alYear: b.alYear ? Number(b.alYear) : null,
    applied,
    pure,
    publishAt: resolvePublishAt(b, existing),
  };
};

admin.get('/written-papers', async (req, res) => {
  const now = new Date();
  const [papers, counts] = await Promise.all([
    db.q('select * from written_papers order by "publishAt" desc').then(db.rows),
    db.q('select paper, part, count(*)::int as n from submissions where "submittedAt" is not null group by paper, part'),
  ]);
  const n = {};
  counts.forEach((c) => { n[`${c.paper}:${c.part}`] = c.n; });
  res.json(papers.map((p) => ({
    ...p,
    published: p.publishAt <= now,
    submitted: { applied: n[`${p._id}:applied`] || 0, pure: n[`${p._id}:pure`] || 0 },
  })));
});

admin.post('/written-papers', async (req, res) => {
  const doc = await db.insert('written_papers', readBody(req.body));
  await log(req.user, 'create', 'Written Paper', doc.title);
  res.json(doc);
});

admin.put('/written-papers/:id', async (req, res) => {
  const cur = await getPaper(req.params.id);
  if (!cur) throw httpErr(404, 'Paper not found');
  const d = readBody(req.body, cur);
  // a part that is no longer uploaded is cleared (null)
  const doc = await db.update('written_papers', cur._id, { ...d, applied: d.applied || null, pure: d.pure || null });
  await log(req.user, 'update', 'Written Paper', doc.title);
  res.json(doc);
});

admin.delete('/written-papers/:id', async (req, res) => {
  const exists = await getPaper(req.params.id);
  if (exists) {
    const subs = await db.q('select files from submissions where paper = $1', [exists._id]);
    await rmFiles(subs.flatMap((s) => s.files));
    const doc = await db.remove('written_papers', exists._id); // submissions removed by ON DELETE CASCADE
    await log(req.user, 'delete', 'Written Paper', doc.title);
  }
  res.json({ ok: true });
});

// Ranking with filters (A/L year, paper type, part, paper, province, district, search)
admin.get('/ranking', async (req, res) => {
  const { alYear, kind, part, paper, province, district, q, includeAll } = req.query;
  const { rows, settings } = await buildRanking({ alYear, kind, part, paper, province, district, q, includeAll: includeAll === 'true' });
  res.json({ rows, settings });
});

// Minimum % of papers a student must have done to be ranked (Theory and Revision separately)
admin.get('/ranking-settings', async (req, res) => res.json(await getRankSettings()));
admin.put('/ranking-settings', async (req, res) => {
  const out = {};
  for (const k of KINDS) {
    const v = Number(req.body[k]);
    if (!Number.isFinite(v) || v < 0 || v > 100) throw httpErr(400, `${k === 'theory' ? 'Theory' : 'Revision'} percentage must be between 0 and 100`);
    out[k] = v;
  }
  await db.upsert('rank_settings', 'rank', out);
  await log(req.user, 'update', 'Ranking', `Minimum papers done: Theory ${out.theory}%, Revision ${out.revision}%`);
  res.json(out);
});

// Submissions list – filter by paper / part / year / marked, search, sort by marks
admin.get('/submissions', async (req, res) => {
  const { paper, part, alYear, status, q, sort = 'recent' } = req.query;
  const where = ['s."submittedAt" is not null'];
  const params = [];
  if (paper) { if (!db.isUuid(String(paper))) return res.json([]); params.push(paper); where.push(`s.paper = $${params.length}`); }
  if (PARTS.includes(part)) { params.push(part); where.push(`s.part = $${params.length}`); }

  let rows = await db.q(
    `select s.*, wp.title as paper_title, wp.applied as paper_applied, wp.pure as paper_pure,
            jsonb_build_object('_id', u.id, 'name', u.name, 'indexNumber', u."indexNumber", 'alYear', u."alYear", 'email', u.email) as student_doc
       from submissions s
       join users u on u.id = s.student
       join written_papers wp on wp.id = s.paper
      where ${where.join(' and ')}
      order by s."submittedAt" desc`,
    params
  );

  rows = rows.map(({ paper_title, paper_applied, paper_pure, student_doc, ...r }) => ({
    ...r,
    _id: r.id,
    student: student_doc,
    paperTitle: paper_title || '—',
    totalMarks: (r.part === 'applied' ? paper_applied : paper_pure)?.totalMarks || 100,
    paper: r.paper,
  }));
  if (alYear) rows = rows.filter((r) => String(r.student?.alYear) === String(alYear));
  if (status === 'marked') rows = rows.filter((r) => r.marks != null);
  if (status === 'unmarked') rows = rows.filter((r) => r.marks == null);
  if (q) {
    const k = String(q).toLowerCase();
    rows = rows.filter((r) => `${r.student?.name || ''} ${r.student?.indexNumber || ''}`.toLowerCase().includes(k));
  }
  if (sort === 'marks_desc' || sort === 'marks_asc') {
    const dir = sort === 'marks_desc' ? -1 : 1;
    // unmarked submissions always go to the bottom
    rows.sort((a, b) => (a.marks == null) - (b.marks == null) || (a.marks == null ? 0 : dir * (a.marks - b.marks)));
  }
  res.json(rows);
});

admin.put('/submissions/:id/marks', async (req, res) => {
  const cur = await db.findById('submissions', req.params.id);
  if (!cur || !cur.submittedAt) throw httpErr(404, 'Submission not found');
  const paper = await getPaper(cur.paper);
  const raw = req.body.marks;
  let patch;
  if (raw === null || raw === '' || raw === undefined) {
    patch = { marks: null, markedAt: null };
  } else {
    const v = Number(raw);
    const total = paper?.[cur.part]?.totalMarks || 100;
    if (!Number.isFinite(v) || v < 0 || v > total) throw httpErr(400, `Marks must be between 0 and ${total}`);
    patch = { marks: v, markedAt: new Date() };
  }
  const s = await db.update('submissions', cur._id, patch);
  const st = await db.findById('users', s.student);
  await log(req.user, 'marks', 'Written Paper', `${st?.indexNumber || ''} ${st?.name || ''} – ${paper?.title || ''} (${s.part}): ${s.marks ?? 'cleared'}`);
  res.json({ ok: true, marks: s.marks });
});

// ======================================================================
// STUDENT  (mounted inside routes/student.js, already protected)
// ======================================================================
const student = express.Router();

// SQL condition: published already, and for my A/L year (or for every year)
const PUBLISHED = '"publishAt" <= now() and ("alYear" = $1 or "alYear" is null)';

// Work out what the student should see for one part (applied / pure)
const partInfo = (paper, part, sub, now = Date.now()) => {
  const p = paper[part];
  if (!p?.file) return null;
  const info = { durationMin: p.durationMin, submissionMin: subMin(p), totalMarks: p.totalMarks, status: 'todo', startedAt: null, endsAt: null, submitEndsAt: null, submittedAt: null, late: false, marks: null, file: null, markingScheme: null };
  if (!sub) return info;
  info.startedAt = sub.startedAt;
  info.endsAt = new Date(+sub.startedAt + mins(p.durationMin)); // paper time ends
  info.submitEndsAt = new Date(+info.endsAt + mins(subMin(p))); // submission time starts when the paper time ends
  if (sub.submittedAt) {
    info.submittedAt = sub.submittedAt;
    info.late = !!sub.late;
    info.marks = sub.marks ?? null;
    info.status = sub.marks != null ? 'marked' : 'uploaded';
  } else if (now < +info.endsAt) info.status = 'in_progress';
  else if (now <= +info.submitEndsAt) info.status = 'upload_pending';
  else info.status = 'missed';
  // once the paper is finished (uploaded / marked / missed) the student may open the question paper again at any time
  if (['uploaded', 'marked', 'missed'].includes(info.status)) { info.file = p.file; info.markingScheme = p.markingScheme || null; }
  return info;
};

const load = async (req) => {
  const { id, part } = req.params;
  if (!PARTS.includes(part) || !db.isUuid(String(id))) throw httpErr(404, 'Paper not found');
  const paper = db.withId(await db.q1(`select * from written_papers where id = $2 and ${PUBLISHED}`, [req.user.alYear, id]));
  if (!paper || !paper[part]?.file) throw httpErr(404, 'Paper not found');
  return { paper, part };
};

const session = (paper, part, sub) => {
  const now = new Date();
  return {
    ...partInfo(paper, part, sub, +now),
    paperId: paper._id,
    title: paper.title,
    part,
    file: paper[part].file, // the exam page always needs the paper (the student has started it)
    files: sub.files || [],
    now,
  };
};

// My average %, rank and the top 3 – separately for Theory and Revision papers, inside my A/L year
student.get('/ranking', async (req, res) => {
  const me = String(req.user._id);
  const one = async (kind) => {
    const { rows, settings, totalFor } = await buildRanking({ alYear: req.user.alYear, kind, includeAll: true });
    const mine = rows.find((r) => String(r.studentId) === me);
    const ranked = rows.filter((r) => r.qualified);
    const total = mine ? mine[`${kind}Total`] : totalFor(req.user.alYear, kind);
    const done = mine ? mine[`${kind}Done`] : 0;
    return {
      ranked: !!mine?.qualified,
      average: mine?.qualified ? mine.average : null,
      rank: mine?.qualified ? mine.rank : null,
      outOf: ranked.length,
      done, total, percent: total ? r2((done / total) * 100) : 0, minPercent: settings[kind],
      top: ranked.slice(0, 3).map((r) => ({ rank: r.rank, name: r.name, school: r.school, image: r.image, average: r.average, papers: r.papers, isMe: String(r.studentId) === me })),
    };
  };
  const [theory, revision] = await Promise.all([one('theory'), one('revision')]);
  res.json({ alYear: req.user.alYear, theory, revision });
});

student.get('/written-papers', async (req, res) => {
  const papers = db.rows(await db.q(`select * from written_papers where ${PUBLISHED} order by "publishAt" desc`, [req.user.alYear]));
  const subs = papers.length ? await db.q('select * from submissions where student = $1 and paper = any($2::uuid[])', [req.user._id, papers.map((p) => p._id)]) : [];
  const now = Date.now();
  res.json({
    papers: papers.map((p) => {
      const get = (part) => partInfo(p, part, subs.find((s) => String(s.paper) === String(p._id) && s.part === part), now);
      return { _id: p._id, title: p.title, kind: kindOf(p), description: p.description, alYear: p.alYear, publishAt: p.publishAt, applied: get('applied'), pure: get('pure') };
    }),
  });
});

// Click "Start Applied/Pure Paper" -> the timer starts here (server time) and cannot be restarted
student.post('/written-papers/:id/:part/start', async (req, res) => {
  const { paper, part } = await load(req);
  // insert once; a double click hits the unique key and just returns the existing row (startedAt never changes)
  const sub = await db.q1(
    `insert into submissions (paper, student, part, "startedAt") values ($1,$2,$3, now())
     on conflict (paper, student, part) do update set paper = excluded.paper returning *`,
    [paper._id, req.user._id, part]
  );
  if (sub.submittedAt) throw httpErr(400, 'You have already submitted this paper');
  res.json(session(paper, part, sub));
});

student.get('/written-papers/:id/:part/session', async (req, res) => {
  const { paper, part } = await load(req);
  const sub = await db.q1('select * from submissions where paper = $1 and student = $2 and part = $3', [paper._id, req.user._id, part]);
  if (!sub) throw httpErr(404, 'You have not started this paper yet');
  res.json(session(paper, part, sub));
});

student.post('/written-papers/:id/:part/submit', answers.array('files', 20), async (req, res) => {
  // validate BEFORE uploading anything to Storage
  const { paper, part } = await load(req);
  const files = req.files || [];

  const cur = await db.q1('select * from submissions where paper = $1 and student = $2 and part = $3', [paper._id, req.user._id, part]);
  if (!cur) throw httpErr(400, 'Start the paper before uploading your answers');
  if (cur.marks != null) throw httpErr(400, 'This paper has already been marked');
  const endsAt = +cur.startedAt + mins(paper[part].durationMin);
  const now = Date.now();
  if (now > endsAt + mins(subMin(paper[part]))) throw httpErr(400, 'The submission time for this paper has ended');
  if (!files.length) throw httpErr(400, 'Select at least one file (photo or PDF of your answers)');

  const uploaded = [];
  try {
    for (const f of files) uploaded.push((await saveFile(f)).url);
  } catch (e) { await rmFiles(uploaded); throw e; }

  const old = cur.files;
  const sub = await db.update('submissions', cur.id, { files: uploaded, submittedAt: new Date(now), late: now > endsAt });
  await rmFiles(old);
  await log(req.user, 'submit', 'Written Paper', `${paper.title} (${part})`);
  res.json(session(paper, part, sub));
});

module.exports = { admin, student };
