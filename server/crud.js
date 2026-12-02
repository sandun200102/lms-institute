const express = require('express');
const db = require('./db');
const { log } = require('./utils');

// Generic CRUD router with activity logging.
// `order` and `select` are fixed strings written in the code (never user input).
module.exports = (table, entity, { order = '"createdAt" desc', select, alias = '', check } = {}) => {
  const r = express.Router();
  const base = select || `select * from ${table}`;
  const one = (id) => (db.isUuid(id) ? db.q1(`${base} ${alias ? `where ${alias}.id` : 'where id'} = $1`, [id]).then(db.withId) : null);
  const label = (d) => d.title || d.name || '';

  r.get('/', async (req, res) => res.json(db.rows(await db.q(`${base} order by ${order}`))));
  r.get('/:id', async (req, res) => {
    const doc = await one(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  });
  r.post('/', async (req, res) => {
    const bad = check && check(req.body);
    if (bad) return res.status(400).json({ message: bad });
    const doc = await db.insert(table, req.body);
    await log(req.user, 'create', entity, label(doc));
    res.json(doc);
  });
  r.put('/:id', async (req, res) => {
    const cur = await db.findById(table, req.params.id);
    if (!cur) return res.status(404).json({ message: 'Not found' });
    if (check) {
      const bad = check({ ...cur, ...req.body });
      if (bad) return res.status(400).json({ message: bad });
    }
    const doc = await db.update(table, req.params.id, req.body);
    await log(req.user, 'update', entity, label(doc));
    res.json(doc);
  });
  r.delete('/:id', async (req, res) => {
    const doc = await db.remove(table, req.params.id);
    if (doc) await log(req.user, 'delete', entity, label(doc));
    res.json({ ok: true });
  });
  return r;
};
