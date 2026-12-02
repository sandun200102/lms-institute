const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

const BUCKET = process.env.SUPABASE_BUCKET || 'uploads';
const BASE = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');

const supabase = createClient(BASE || 'http://localhost', process.env.SUPABASE_SERVICE_ROLE_KEY || 'missing', {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Files are received in memory, then pushed to Supabase Storage (nothing is written to the server disk)
const storage = multer.memoryStorage();

// Admin uploads: any file up to 100MB (Supabase free plan allows 50MB per file – see README)
exports.upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });

// Public avatar upload: images only, 3MB
exports.avatar = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, f, cb) =>
    /^image\/(png|jpe?g|webp|gif)$/.test(f.mimetype) ? cb(null, true) : cb(new Error('Only image files are allowed')),
});

// Student answer uploads: images or PDF, 15MB each, up to 20 files
exports.answers = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024, files: 20 },
  fileFilter: (req, f, cb) =>
    /^(image\/(png|jpe?g|webp|heic|heif)|application\/pdf)$/.test(f.mimetype)
      ? cb(null, true)
      : cb(Object.assign(new Error('Only image or PDF files are allowed'), { status: 400 })),
});

const publicUrl = (key) => `${BASE}/storage/v1/object/public/${BUCKET}/${key}`;

// Upload one multer file to Supabase Storage and return its public URL
exports.saveFile = async (f) => {
  const key = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${path.extname(f.originalname).toLowerCase()}`;
  const { error } = await supabase.storage.from(BUCKET).upload(key, f.buffer, {
    contentType: f.mimetype || 'application/octet-stream',
    upsert: false,
  });
  if (error) throw Object.assign(new Error('File upload failed: ' + error.message), { status: 500 });
  return { url: publicUrl(key), name: f.originalname };
};

// Delete files by their stored URLs (ignores anything that is not in our bucket)
exports.removeFiles = async (urls = []) => {
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const keys = urls
    .map((u) => String(u || ''))
    .filter((u) => u.includes(marker))
    .map((u) => decodeURIComponent(u.split(marker)[1].split('?')[0]));
  if (!keys.length) return;
  const { error } = await supabase.storage.from(BUCKET).remove(keys);
  if (error) console.error('Storage delete failed:', error.message);
};
