const jwt = require('jsonwebtoken');
const db = require('./db');

exports.sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

exports.log = (user, action, entity, detail = '') =>
  db.q('insert into logs ("userId","userName",action,entity,detail) values ($1,$2,$3,$4,$5)', [
    user?._id || user?.id || null, user?.name || 'System', action, entity, detail,
  ]).catch(() => {});

// Last millisecond of the month that contains `d`
exports.endOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth() + 1, 1, 0, 0, 0, -1);

exports.monthToDate = (m) => {
  if (!m) return new Date();
  const [y, mo] = m.split('-').map(Number);
  return new Date(y, mo - 1, 1);
};

exports.getAccess = (user) =>
  db.q1(
    `select * from access where "expiresAt" > now()
       and (scope = 'all' or (scope = 'year' and "alYear" = $1) or (scope = 'student' and "userId" = $2))
     order by "expiresAt" desc limit 1`,
    [user.alYear, user._id || user.id]
  ).then(db.withId);

exports.studentHasAccess = (u, accs) =>
  accs.some((a) => a.scope === 'all' || (a.scope === 'year' && a.alYear === u.alYear) || (a.scope === 'student' && String(a.userId) === String(u._id || u.id)));

// ---- Email via Google Apps Script web app ----
exports.sendMail = async (to, subject, html) => {
  const url = process.env.APPS_SCRIPT_URL;
  if (!url) {
    console.log(`\n[MAIL - APPS_SCRIPT_URL not set, printing instead]\nTo: ${to}\nSubject: ${subject}\n${html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')}\n`);
    return;
  }
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ secret: process.env.APPS_SCRIPT_SECRET, to, subject, html, senderName: process.env.SITE_NAME || 'Combined Maths' }),
  });
  const d = await r.json().catch(() => ({}));
  if (!d.ok) throw new Error('Email sending failed: ' + (d.error || r.status));
};

exports.template = (heading, body) => `
<div style="font-family:Helvetica,Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden">
  <div style="background:#3730a3;color:#fff;padding:20px 24px;font-size:20px;font-weight:bold">&#8721; ${process.env.SITE_NAME || 'Combined Maths'}</div>
  <div style="padding:24px;color:#111827;line-height:1.6"><h2 style="margin-top:0">${heading}</h2>${body}</div>
</div>`;
