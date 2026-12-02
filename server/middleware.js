const jwt = require('jsonwebtoken');
const db = require('./db');

const SECRET_FIELDS = ['password', 'code', 'codePurpose', 'codeExpires'];
exports.safeUser = (u) => {
  const o = { ...u };
  SECRET_FIELDS.forEach((k) => delete o[k]);
  return o;
};

exports.protect = async (req, res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Not authorized' });
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const u = await db.findById('users', id);
    if (!u || u.blocked) return res.status(401).json({ message: 'Account unavailable' });
    req.user = exports.safeUser(u);
    next();
  } catch {
    res.status(401).json({ message: 'Session expired, please login again' });
  }
};

exports.adminOnly = (req, res, next) =>
  req.user?.role === 'admin' ? next() : res.status(403).json({ message: 'Admins only' });
