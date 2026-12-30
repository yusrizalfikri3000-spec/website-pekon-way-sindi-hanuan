const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const db = require('../db');
const { getAutomaticPrayerTimes, searchPrayerCities } = require('../prayerService');
const { syncPekonDataFromResidents } = require('../residentSync');
const {
  TOKEN_COOKIE_NAME,
  hashPassword,
  verifyPassword,
  signToken,
  requireAdmin,
} = require('../auth');

const router = express.Router();
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
const SUPABASE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'pekon-uploads';

const UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'uploads');
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function getSupabaseClient() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return null;
  const { createClient } = require('@supabase/supabase-js');
  return createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// ==================== AUTH ROUTES ====================
router.post('/auth/login', ah(async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username dan password wajib diisi.' });
  }
  const user = await db.get('SELECT * FROM users WHERE username = ?', [String(username).trim()]);
  if (!user || !verifyPassword(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Username atau password salah.' });
  }

  const token = signToken({
    id: user.id,
    username: user.username,
    full_name: user.full_name,
    role: user.role,
  });

  res.cookie(TOKEN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
    },
  });
}));

router.post('/auth/logout', (req, res) => {
  res.clearCookie(TOKEN_COOKIE_NAME);
  res.json({ message: 'Logout berhasil.' });
});

router.get('/auth/me', requireAdmin, ah(async (req, res) => {
  const user = await db.get(
    'SELECT id, username, full_name, email, role, created_at FROM users WHERE id = ?',
    [Number(req.admin.id)]
  );
  if (!user) return res.status(401).json({ error: 'Akun tidak ditemukan.' });
  res.json({ user });
}));

router.put('/auth/profile', requireAdmin, ah(async (req, res) => {
  const { full_name, email, current_password, new_password } = req.body || {};
  const user = await db.get('SELECT * FROM users WHERE id = ?', [Number(req.admin.id)]);
  if (!user) return res.status(404).json({ error: 'User tidak ditemukan.' });

  if (new_password) {
    if (!current_password || !verifyPassword(String(current_password), user.password_hash)) {
      return res.status(400).json({ error: 'Password saat ini tidak sesuai.' });
    }
    if (String(new_password).length < 6) {
      return res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
    }
    await db.run('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
      hashPassword(String(new_password)),
      user.id,
    ]);
  }

  await db.run('UPDATE users SET full_name = ?, email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
    full_name ? String(full_name).trim() : user.full_name,
    email !== undefined ? String(email).trim() : user.email,
    user.id,
  ]);

  const updated = await db.get('SELECT id, username, full_name, email, role FROM users WHERE id = ?', [user.id]);
  res.json({ user: updated, message: 'Profil admin berhasil diperbarui.' });
}));

// ==================== PROTECTED ADMIN ROUTES ====================
router.use('/admin', requireAdmin);

router.get('/admin/dashboard', ah(async (req, res) => {
  const [
    articlesCount,
    officialsCount,
    pendingLetters,
    openComplaints,
    lapakCount,
    placesCount,
    albumsCount,
    popTotals,
    latestRequests,
    latestComplaints,
    latestYearRow,
  ] = await Promise.all([
    db.get('SELECT COUNT(*) AS c FROM articles'),
    db.get('SELECT COUNT(*) AS c FROM officials WHERE is_active = 1'),
    db.get("SELECT COUNT(*) AS c FROM service_requests WHERE status IN ('menunggu','diproses')"),
    db.get("SELECT COUNT(*) AS c FROM complaints WHERE status != 'selesai'"),
    db.get('SELECT COUNT(*) AS c FROM lapak_products'),
    db.get('SELECT COUNT(*) AS c FROM places'),
    db.get('SELECT COUNT(*) AS c FROM gallery_albums'),
    db.get('SELECT COALESCE(SUM(male_count + female_count), 0) AS total_pop, COALESCE(SUM(kk_count), 0) AS total_kk, COUNT(*) AS hamlets FROM hamlets'),
    db.all(`
      SELECT sr.*, lt.name AS letter_name
      FROM service_requests sr
      JOIN letter_types lt ON lt.id = sr.letter_type_id
      ORDER BY sr.created_at DESC LIMIT 5
    `),
    db.all('SELECT * FROM complaints ORDER BY created_at DESC LIMIT 5'),
    db.get('SELECT MAX(fiscal_year) AS y FROM apbp_items'),
  ]);

  const fiscalYear = Number(latestYearRow?.y || new Date().getFullYear());
  const apbpTotals = await db.all(
    `SELECT type, COALESCE(SUM(budget_amount), 0) AS budget, COALESCE(SUM(realized_amount), 0) AS realized
     FROM apbp_items WHERE fiscal_year = ? GROUP BY type`,
    [fiscalYear]
  );

  res.json({
    counts: {
      articles: Number(articlesCount?.c || 0),
      officials: Number(officialsCount?.c || 0),
      pending_letters: Number(pendingLetters?.c || 0),
      open_complaints: Number(openComplaints?.c || 0),
      lapak: Number(lapakCount?.c || 0),
      places: Number(placesCount?.c || 0),
      albums: Number(albumsCount?.c || 0),
      population: Number(popTotals?.total_pop || 0),
      kk: Number(popTotals?.total_kk || 0),
      hamlets: Number(popTotals?.hamlets || 0),
    },
    apbp: {
      fiscal_year: fiscalYear,
      totals: apbpTotals.map((t) => ({ ...t, budget: Number(t.budget || 0), realized: Number(t.realized || 0) })),
    },
    latestRequests,
    latestComplaints,
  });
}));

// Upload file (Supabase Storage -> Data URL fallback on Vercel -> Local disk locally)
router.post('/admin/upload', upload.single('file'), ah(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Tidak ada file yang diunggah.' });
  }

  const ext = path.extname(req.file.originalname).toLowerCase() || '.bin';
  const base = path
    .basename(req.file.originalname, ext)
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .slice(0, 40);
  const filename = `${Date.now()}-${base}${ext}`;

  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.storage.createBucket(SUPABASE_BUCKET, { public: true }).catch(() => {});
    const { error: upErr } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .upload(filename, req.file.buffer, {
        contentType: req.file.mimetype || 'application/octet-stream',
        upsert: false,
      });
    if (upErr) {
      throw new Error(`Gagal upload ke Supabase Storage: ${upErr.message}`);
    }
    const { data: pubData } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(filename);
    return res.json({
      url: pubData.publicUrl,
      filename: req.file.originalname,
      size: req.file.size,
      storage: 'supabase',
    });
  }

  if (process.env.VERCEL) {
    if (req.file.size > 2 * 1024 * 1024) {
      return res.status(400).json({
        error: 'Ukuran file maksimal 2MB jika Supabase Storage belum dikonfigurasi (SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY).',
      });
    }
    const dataUrl = `data:${req.file.mimetype || 'application/octet-stream'};base64,${req.file.buffer.toString('base64')}`;
    return res.json({
      url: dataUrl,
      filename: req.file.originalname,
      size: req.file.size,
      storage: 'inline',
    });
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), req.file.buffer);
  res.json({
    url: `/uploads/${filename}`,
    filename: req.file.originalname,
    size: req.file.size,
    storage: 'local',
  });
}));

// Settings
router.get('/admin/settings', ah(async (req, res) => {
  res.json({ settings: await db.getAllSettings() });
}));

router.put('/admin/settings', ah(async (req, res) => {
  const { settings, category = 'general' } = req.body || {};
  if (!settings || typeof settings !== 'object') {
    return res.status(400).json({ error: 'Format settings tidak valid.' });
  }
  await db.transaction(async (tx) => {
    for (const [key, value] of Object.entries(settings)) {
      await db.upsertSetting(key, value, category, tx);
    }
  });
  res.json({ settings: await db.getAllSettings(), message: 'Semua pengaturan website pekon berhasil disimpan.' });
}));

// Announcements
router.get('/admin/announcements', ah(async (req, res) => {
  res.json({ items: await db.all('SELECT * FROM announcements ORDER BY sort_order ASC, id DESC') });
}));
router.post('/admin/announcements', ah(async (req, res) => {
  const { title, content, link_url = '', is_active = 1, sort_order = 0 } = req.body || {};
  if (!title || !content) return res.status(400).json({ error: 'Judul dan isi info wajib diisi.' });
  const r = await db.insert(
    'INSERT INTO announcements (title, content, link_url, is_active, sort_order) VALUES (?, ?, ?, ?, ?)',
    [title, content, link_url, is_active ? 1 : 0, Number(sort_order) || 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM announcements WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/announcements/:id', ah(async (req, res) => {
  const { title, content, link_url = '', is_active = 1, sort_order = 0 } = req.body || {};
  await db.run(
    'UPDATE announcements SET title = ?, content = ?, link_url = ?, is_active = ?, sort_order = ? WHERE id = ?',
    [title, content, link_url, is_active ? 1 : 0, Number(sort_order) || 0, Number(req.params.id)]
  );
  res.json({ item: await db.get('SELECT * FROM announcements WHERE id = ?', [Number(req.params.id)]) });
}));
router.delete('/admin/announcements/:id', ah(async (req, res) => {
  await db.run('DELETE FROM announcements WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Sekilas info dihapus.' });
}));

// Articles
router.get('/admin/articles', ah(async (req, res) => {
  res.json({ items: await db.all('SELECT * FROM articles ORDER BY published_at DESC, id DESC') });
}));
router.post('/admin/articles', ah(async (req, res) => {
  const { title, category = 'Berita Pekon', excerpt, content, image_url = '', author_name = 'Admin Pekon', is_featured = 0, is_published = 1, published_at } = req.body || {};
  if (!title || !content) return res.status(400).json({ error: 'Judul dan isi artikel wajib diisi.' });
  let slug = slugify(title) || `artikel-${Date.now()}`;
  const exists = await db.get('SELECT id FROM articles WHERE slug = ?', [slug]);
  if (exists) slug = `${slug}-${Date.now().toString().slice(-4)}`;

  const cleanExcerpt = excerpt && excerpt.trim() ? excerpt.trim() : String(content).replace(/\s+/g, ' ').slice(0, 160);
  const pubDate = published_at || new Date().toISOString().slice(0, 19).replace('T', ' ');
  const r = await db.insert(
    `INSERT INTO articles (title, slug, category, excerpt, content, image_url, author_name, is_featured, is_published, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [title, slug, category, cleanExcerpt, content, image_url, author_name, is_featured ? 1 : 0, is_published ? 1 : 0, pubDate]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM articles WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/articles/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { title, category, excerpt, content, image_url = '', author_name = 'Admin Pekon', is_featured = 0, is_published = 1, published_at } = req.body || {};
  const existing = await db.get('SELECT * FROM articles WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Artikel tidak ditemukan.' });
  const cleanExcerpt = excerpt && excerpt.trim() ? excerpt.trim() : String(content || existing.content).replace(/\s+/g, ' ').slice(0, 160);
  await db.run(
    `UPDATE articles SET title = ?, category = ?, excerpt = ?, content = ?, image_url = ?, author_name = ?, is_featured = ?, is_published = ?, published_at = COALESCE(?, published_at), updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [title, category, cleanExcerpt, content, image_url, author_name, is_featured ? 1 : 0, is_published ? 1 : 0, published_at || null, id]
  );
  res.json({ item: await db.get('SELECT * FROM articles WHERE id = ?', [id]) });
}));
router.delete('/admin/articles/:id', ah(async (req, res) => {
  await db.run('DELETE FROM articles WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Artikel dihapus.' });
}));

// Officials
router.get('/admin/officials', ah(async (req, res) => {
  res.json({ items: await db.all('SELECT * FROM officials ORDER BY sort_order ASC, id ASC') });
}));
router.post('/admin/officials', ah(async (req, res) => {
  const { name, nip_niap = '', position, group_type = 'pemerintah', bio = '', phone = '', photo_url = '/uploads/defaults/avatar-staff.svg', sort_order = 0, is_active = 1 } = req.body || {};
  if (!name || !position) return res.status(400).json({ error: 'Nama dan jabatan aparatur wajib diisi.' });
  const r = await db.insert(
    'INSERT INTO officials (name, nip_niap, position, group_type, bio, phone, photo_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [name, nip_niap, position, group_type, bio, phone, photo_url, Number(sort_order) || 0, is_active ? 1 : 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM officials WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/officials/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { name, nip_niap = '', position, group_type = 'pemerintah', bio = '', phone = '', photo_url = '', sort_order = 0, is_active = 1 } = req.body || {};
  await db.run(
    'UPDATE officials SET name = ?, nip_niap = ?, position = ?, group_type = ?, bio = ?, phone = ?, photo_url = ?, sort_order = ?, is_active = ? WHERE id = ?',
    [name, nip_niap, position, group_type, bio, phone, photo_url, Number(sort_order) || 0, is_active ? 1 : 0, id]
  );
  res.json({ item: await db.get('SELECT * FROM officials WHERE id = ?', [id]) });
}));
router.delete('/admin/officials/:id', ah(async (req, res) => {
  await db.run('DELETE FROM officials WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Data aparatur dihapus.' });
}));

// Institutions
router.get('/admin/institutions', ah(async (req, res) => {
  res.json({ items: await db.all('SELECT * FROM institutions ORDER BY sort_order ASC, id ASC') });
}));
router.post('/admin/institutions', ah(async (req, res) => {
  const { name, short_name = '', leader_name = '', member_count = 0, description = '', programs = '', image_url = '', sort_order = 0, is_active = 1 } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Nama lembaga wajib diisi.' });
  const r = await db.insert(
    'INSERT INTO institutions (name, short_name, leader_name, member_count, description, programs, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [name, short_name, leader_name, Number(member_count) || 0, description, programs, image_url, Number(sort_order) || 0, is_active ? 1 : 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM institutions WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/institutions/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { name, short_name = '', leader_name = '', member_count = 0, description = '', programs = '', image_url = '', sort_order = 0, is_active = 1 } = req.body || {};
  await db.run(
    'UPDATE institutions SET name = ?, short_name = ?, leader_name = ?, member_count = ?, description = ?, programs = ?, image_url = ?, sort_order = ?, is_active = ? WHERE id = ?',
    [name, short_name, leader_name, Number(member_count) || 0, description, programs, image_url, Number(sort_order) || 0, is_active ? 1 : 0, id]
  );
  res.json({ item: await db.get('SELECT * FROM institutions WHERE id = ?', [id]) });
}));
router.delete('/admin/institutions/:id', ah(async (req, res) => {
  await db.run('DELETE FROM institutions WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Lembaga dihapus.' });
}));

// Hamlets (Pemangku)
router.get('/admin/hamlets', ah(async (req, res) => {
  res.json({ items: await db.all('SELECT * FROM hamlets ORDER BY sort_order ASC, id ASC') });
}));
router.post('/admin/hamlets', ah(async (req, res) => {
  const { name, head_name, rt_count = 0, kk_count = 0, male_count = 0, female_count = 0, area_ha = 0, description = '', sort_order = 0 } = req.body || {};
  if (!name || !head_name) return res.status(400).json({ error: 'Nama pemangku dan kepala pemangku wajib diisi.' });
  const r = await db.insert(
    'INSERT INTO hamlets (name, head_name, rt_count, kk_count, male_count, female_count, area_ha, description, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [name, head_name, Number(rt_count) || 0, Number(kk_count) || 0, Number(male_count) || 0, Number(female_count) || 0, Number(area_ha) || 0, description, Number(sort_order) || 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM hamlets WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/hamlets/bulk', ah(async (req, res) => {
  const { items } = req.body || {};
  if (!Array.isArray(items)) return res.status(400).json({ error: 'Format items tidak valid.' });
  await db.transaction(async (tx) => {
    for (const h of items) {
      if (!h.id) continue;
      await tx.run(
        'UPDATE hamlets SET name = ?, head_name = ?, rt_count = ?, kk_count = ?, male_count = ?, female_count = ?, area_ha = ?, description = ?, sort_order = ? WHERE id = ?',
        [
          String(h.name || '').trim(),
          String(h.head_name || '').trim(),
          Number(h.rt_count) || 0,
          Number(h.kk_count) || 0,
          Number(h.male_count) || 0,
          Number(h.female_count) || 0,
          Number(h.area_ha) || 0,
          h.description || '',
          Number(h.sort_order) || 0,
          Number(h.id),
        ]
      );
    }
  });
  res.json({
    items: await db.all('SELECT * FROM hamlets ORDER BY sort_order ASC, id ASC'),
    message: 'Semua data pemangku berhasil diperbarui ke database.',
  });
}));
router.put('/admin/hamlets/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'ID pemangku tidak valid.' });
  const { name, head_name, rt_count = 0, kk_count = 0, male_count = 0, female_count = 0, area_ha = 0, description = '', sort_order = 0 } = req.body || {};
  await db.run(
    'UPDATE hamlets SET name = ?, head_name = ?, rt_count = ?, kk_count = ?, male_count = ?, female_count = ?, area_ha = ?, description = ?, sort_order = ? WHERE id = ?',
    [name, head_name, Number(rt_count) || 0, Number(kk_count) || 0, Number(male_count) || 0, Number(female_count) || 0, Number(area_ha) || 0, description, Number(sort_order) || 0, id]
  );
  res.json({ item: await db.get('SELECT * FROM hamlets WHERE id = ?', [id]) });
}));
router.delete('/admin/hamlets/:id', ah(async (req, res) => {
  await db.run('DELETE FROM hamlets WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Data pemangku dihapus.' });
}));

// Population Stats
router.get('/admin/population-stats', ah(async (req, res) => {
  res.json({ items: await db.all('SELECT * FROM population_stats ORDER BY category ASC, sort_order ASC, id ASC') });
}));
router.post('/admin/population-stats', ah(async (req, res) => {
  const { category, label, male_count = 0, female_count = 0, sort_order = 0 } = req.body || {};
  if (!category || !label) return res.status(400).json({ error: 'Kategori dan label statistik wajib diisi.' });
  const m = Number(male_count) || 0;
  const f = Number(female_count) || 0;
  const r = await db.insert(
    'INSERT INTO population_stats (category, label, male_count, female_count, total_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
    [category, label, m, f, m + f, Number(sort_order) || 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM population_stats WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/population-stats/bulk', ah(async (req, res) => {
  const { items } = req.body || {};
  if (!Array.isArray(items)) return res.status(400).json({ error: 'Format items tidak valid.' });
  await db.transaction(async (tx) => {
    for (const row of items) {
      const m = Number(row.male_count) || 0;
      const f = Number(row.female_count) || 0;
      await tx.run(
        'UPDATE population_stats SET label = ?, male_count = ?, female_count = ?, total_count = ?, sort_order = ? WHERE id = ?',
        [row.label, m, f, m + f, Number(row.sort_order) || 0, Number(row.id)]
      );
    }
  });
  res.json({
    items: await db.all('SELECT * FROM population_stats ORDER BY category ASC, sort_order ASC, id ASC'),
    message: 'Semua data statistik berhasil diperbarui.',
  });
}));
router.post('/admin/population-stats/sync-gender', ah(async (req, res) => {
  const sums = await db.get('SELECT COALESCE(SUM(male_count), 0) AS m, COALESCE(SUM(female_count), 0) AS f FROM hamlets');
  const m = Number(sums?.m || 0);
  const f = Number(sums?.f || 0);
  await db.transaction(async (tx) => {
    await tx.run("DELETE FROM population_stats WHERE category = 'jenis_kelamin'");
    await tx.run(
      'INSERT INTO population_stats (category, label, male_count, female_count, total_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      ['jenis_kelamin', 'Laki-Laki', m, 0, m, 1]
    );
    await tx.run(
      'INSERT INTO population_stats (category, label, male_count, female_count, total_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      ['jenis_kelamin', 'Perempuan', 0, f, f, 2]
    );
  });
  res.json({
    items: await db.all('SELECT * FROM population_stats ORDER BY category ASC, sort_order ASC, id ASC'),
    message: `Statistik Jenis Kelamin disinkronkan (L: ${m}, P: ${f}).`,
  });
}));
router.put('/admin/population-stats/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { category, label, male_count = 0, female_count = 0, sort_order = 0 } = req.body || {};
  const m = Number(male_count) || 0;
  const f = Number(female_count) || 0;
  await db.run(
    'UPDATE population_stats SET category = ?, label = ?, male_count = ?, female_count = ?, total_count = ?, sort_order = ? WHERE id = ?',
    [category, label, m, f, m + f, Number(sort_order) || 0, id]
  );
  res.json({ item: await db.get('SELECT * FROM population_stats WHERE id = ?', [id]) });
}));
router.delete('/admin/population-stats/:id', ah(async (req, res) => {
  await db.run('DELETE FROM population_stats WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Data statistik dihapus.' });
}));

// ==================== RESIDENTS ====================
router.get('/admin/residents', ah(async (req, res) => {
  const { q = '', hamlet_id = '', gender = '', status = '' } = req.query;
  const where = ['1=1'];
  const params = [];

  if (q && String(q).trim()) {
    const kw = `%${String(q).trim()}%`;
    where.push('(r.nik LIKE ? OR r.kk_number LIKE ? OR LOWER(r.full_name) LIKE LOWER(?))');
    params.push(kw, kw, kw);
  }
  if (hamlet_id) {
    where.push('r.hamlet_id = ?');
    params.push(Number(hamlet_id));
  }
  if (gender) {
    where.push('r.gender = ?');
    params.push(gender);
  }
  if (status) {
    where.push('r.status = ?');
    params.push(status);
  }

  const [items, sumRow] = await Promise.all([
    db.all(
      `SELECT r.*, h.name AS hamlet_name
       FROM residents r
       LEFT JOIN hamlets h ON h.id = r.hamlet_id
       WHERE ${where.join(' AND ')}
       ORDER BY r.id DESC`,
      params
    ),
    db.get(`
      SELECT
        COUNT(*) AS total_all,
        SUM(CASE WHEN status = 'aktif' THEN 1 ELSE 0 END) AS total_aktif,
        SUM(CASE WHEN status = 'aktif' AND gender = 'Laki-Laki' THEN 1 ELSE 0 END) AS total_male,
        SUM(CASE WHEN status = 'aktif' AND gender = 'Perempuan' THEN 1 ELSE 0 END) AS total_female,
        COUNT(DISTINCT CASE WHEN status = 'aktif' THEN kk_number END) AS total_kk
      FROM residents
    `),
  ]);

  res.json({
    items,
    summary: {
      total_all: Number(sumRow?.total_all || 0),
      total_aktif: Number(sumRow?.total_aktif || 0),
      total_male: Number(sumRow?.total_male || 0),
      total_female: Number(sumRow?.total_female || 0),
      total_kk: Number(sumRow?.total_kk || 0),
    },
  });
}));

router.post('/admin/residents', ah(async (req, res) => {
  const b = req.body || {};
  const nik = String(b.nik || '').replace(/\D/g, '');
  const kk_number = String(b.kk_number || '').replace(/\D/g, '');
  const full_name = String(b.full_name || '').trim();
  const hamlet_id = Number(b.hamlet_id);

  if (!/^\d{16}$/.test(nik)) return res.status(400).json({ error: 'NIK wajib terdiri dari 16 digit angka.' });
  if (!/^\d{16}$/.test(kk_number)) return res.status(400).json({ error: 'Nomor KK wajib terdiri dari 16 digit angka.' });
  if (!full_name || !hamlet_id) return res.status(400).json({ error: 'Nama Lengkap dan Pemangku wajib diisi.' });

  const exists = await db.get('SELECT id FROM residents WHERE nik = ?', [nik]);
  if (exists) return res.status(409).json({ error: `NIK ${nik} sudah terdaftar di database penduduk.` });

  const r = await db.insert(
    `INSERT INTO residents (
      nik, kk_number, full_name, hamlet_id, rt, gender, birth_place, birth_date,
      religion, education, occupation, citizenship, marital_status, family_role, phone, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      nik,
      kk_number,
      full_name,
      hamlet_id,
      String(b.rt || '01').trim(),
      b.gender === 'Perempuan' ? 'Perempuan' : 'Laki-Laki',
      String(b.birth_place || '').trim(),
      b.birth_date || '1990-01-01',
      b.religion || 'Islam',
      b.education || 'SLTA / Sederajat',
      b.occupation || 'Petani / Pekebun',
      b.citizenship || 'Warga Negara Indonesia (WNI)',
      b.marital_status || 'Kawin',
      b.family_role || 'Kepala Keluarga',
      String(b.phone || '').trim(),
      b.status || 'aktif',
    ]
  );

  const syncResult = b.auto_sync !== false ? await syncPekonDataFromResidents() : null;
  const item = await db.get('SELECT r.*, h.name AS hamlet_name FROM residents r LEFT JOIN hamlets h ON h.id = r.hamlet_id WHERE r.id = ?', [r.lastInsertRowid]);
  res.status(201).json({ item, syncResult, message: 'Data penduduk ditambahkan dan statistik Data Pekon otomatis diperbarui.' });
}));

router.post('/admin/residents/import', ah(async (req, res) => {
  const { items } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Tidak ada baris data penduduk untuk diimpor.' });
  }

  const hamlets = await db.all('SELECT id, name FROM hamlets ORDER BY sort_order ASC, id ASC');
  const defaultHamletId = hamlets[0]?.id;
  if (!defaultHamletId) return res.status(400).json({ error: 'Tambahkan minimal 1 data Pemangku terlebih dahulu.' });

  const findHamletId = (val) => {
    if (!val) return defaultHamletId;
    const str = String(val).trim().toLowerCase();
    const byId = hamlets.find((h) => String(h.id) === str);
    if (byId) return byId.id;
    const byName = hamlets.find((h) => h.name.toLowerCase().includes(str));
    return byName ? byName.id : defaultHamletId;
  };

  let imported = 0;
  await db.transaction(async (tx) => {
    for (const row of items) {
      const nik = String(row.nik || '').replace(/\D/g, '');
      const kk = String(row.kk_number || nik).replace(/\D/g, '');
      const name = String(row.full_name || '').trim();
      if (!/^\d{16}$/.test(nik) || !name) continue;
      await tx.run(
        `INSERT INTO residents (
          nik, kk_number, full_name, hamlet_id, rt, gender, birth_place, birth_date,
          religion, education, occupation, citizenship, marital_status, family_role, phone, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(nik) DO UPDATE SET
          kk_number = excluded.kk_number,
          full_name = excluded.full_name,
          hamlet_id = excluded.hamlet_id,
          rt = excluded.rt,
          gender = excluded.gender,
          birth_place = excluded.birth_place,
          birth_date = excluded.birth_date,
          religion = excluded.religion,
          education = excluded.education,
          occupation = excluded.occupation,
          citizenship = excluded.citizenship,
          marital_status = excluded.marital_status,
          family_role = excluded.family_role,
          phone = excluded.phone,
          status = excluded.status,
          updated_at = CURRENT_TIMESTAMP`,
        [
          nik,
          /^\d{16}$/.test(kk) ? kk : nik,
          name,
          findHamletId(row.hamlet_id || row.hamlet_name),
          String(row.rt || '01').trim(),
          String(row.gender || '').toLowerCase().includes('perempuan') || String(row.gender || '').toUpperCase() === 'P' ? 'Perempuan' : 'Laki-Laki',
          String(row.birth_place || '').trim(),
          row.birth_date || '1990-01-01',
          row.religion || 'Islam',
          row.education || 'SLTA / Sederajat',
          row.occupation || 'Petani / Pekebun',
          row.citizenship || 'Warga Negara Indonesia (WNI)',
          row.marital_status || 'Kawin',
          row.family_role || 'Kepala Keluarga',
          String(row.phone || '').trim(),
          row.status || 'aktif',
        ]
      );
      imported++;
    }
  });

  const syncResult = await syncPekonDataFromResidents();
  res.json({ imported, syncResult, message: `${imported} data penduduk berhasil diimpor dan Data Pekon otomatis diperbarui!` });
}));

router.post('/admin/residents/sync', ah(async (req, res) => {
  const syncResult = await syncPekonDataFromResidents();
  res.json({
    syncResult,
    message: `Berhasil menghitung & menyinkronkan ${syncResult.total_active_residents} penduduk aktif ke seluruh data wilayah & statistik Data Pekon.`,
  });
}));

router.put('/admin/residents/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  const nik = String(b.nik || '').replace(/\D/g, '');
  const kk_number = String(b.kk_number || '').replace(/\D/g, '');
  const full_name = String(b.full_name || '').trim();
  const hamlet_id = Number(b.hamlet_id);

  if (!/^\d{16}$/.test(nik)) return res.status(400).json({ error: 'NIK wajib terdiri dari 16 digit angka.' });
  if (!/^\d{16}$/.test(kk_number)) return res.status(400).json({ error: 'Nomor KK wajib terdiri dari 16 digit angka.' });
  if (!full_name || !hamlet_id) return res.status(400).json({ error: 'Nama Lengkap dan Pemangku wajib diisi.' });

  const dup = await db.get('SELECT id FROM residents WHERE nik = ? AND id != ?', [nik, id]);
  if (dup) return res.status(409).json({ error: `NIK ${nik} sudah digunakan penduduk lain.` });

  await db.run(
    `UPDATE residents SET
      nik = ?, kk_number = ?, full_name = ?, hamlet_id = ?, rt = ?, gender = ?,
      birth_place = ?, birth_date = ?, religion = ?, education = ?, occupation = ?,
      citizenship = ?, marital_status = ?, family_role = ?, phone = ?, status = ?,
      updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      nik,
      kk_number,
      full_name,
      hamlet_id,
      String(b.rt || '01').trim(),
      b.gender === 'Perempuan' ? 'Perempuan' : 'Laki-Laki',
      String(b.birth_place || '').trim(),
      b.birth_date || '1990-01-01',
      b.religion || 'Islam',
      b.education || 'SLTA / Sederajat',
      b.occupation || 'Petani / Pekebun',
      b.citizenship || 'Warga Negara Indonesia (WNI)',
      b.marital_status || 'Kawin',
      b.family_role || 'Kepala Keluarga',
      String(b.phone || '').trim(),
      b.status || 'aktif',
      id,
    ]
  );

  const syncResult = b.auto_sync !== false ? await syncPekonDataFromResidents() : null;
  const item = await db.get('SELECT r.*, h.name AS hamlet_name FROM residents r LEFT JOIN hamlets h ON h.id = r.hamlet_id WHERE r.id = ?', [id]);
  res.json({ item, syncResult, message: 'Data penduduk diperbarui dan statistik Data Pekon otomatis disinkronkan.' });
}));

router.delete('/admin/residents/:id', ah(async (req, res) => {
  await db.run('DELETE FROM residents WHERE id = ?', [Number(req.params.id)]);
  const remRow = await db.get('SELECT COUNT(*) AS c FROM residents');
  const remaining = Number(remRow?.c || 0);
  const syncResult = remaining > 0 || req.query.sync === '1' ? await syncPekonDataFromResidents() : null;
  res.json({ message: 'Data penduduk dihapus.', syncResult });
}));

// Prayer Times API Search & Sync
router.get('/admin/prayer-cities', ah(async (req, res) => {
  const items = await searchPrayerCities(req.query.q || '');
  res.json({ items });
}));

router.post('/admin/prayer-sync', ah(async (req, res) => {
  const { mode, city_id, city_name } = req.body || {};
  const settings = await db.getAllSettings();
  const current = settings.prayer_config || {};
  const nextConfig = {
    mode: mode || current.mode || 'auto',
    city_id: city_id !== undefined ? String(city_id) : (current.city_id || ''),
    city_name: city_name !== undefined ? String(city_name) : (current.city_name || ''),
  };
  await db.upsertSetting('prayer_config', nextConfig, 'modules');
  const prayerTimes = await getAutomaticPrayerTimes({ forceRefresh: true });
  res.json({ prayer_config: nextConfig, prayerTimes, message: 'Jadwal sholat berhasil disinkronkan sesuai wilayah!' });
}));

// APBP
router.get('/admin/apbp', ah(async (req, res) => {
  const items = await db.all('SELECT * FROM apbp_items ORDER BY fiscal_year DESC, type ASC, sort_order ASC, id ASC');
  res.json({ items: items.map((i) => ({ ...i, budget_amount: Number(i.budget_amount || 0), realized_amount: Number(i.realized_amount || 0) })) });
}));
router.post('/admin/apbp', ah(async (req, res) => {
  const { fiscal_year, type, code = '', name, budget_amount = 0, realized_amount = 0, notes = '', sort_order = 0 } = req.body || {};
  if (!fiscal_year || !type || !name) return res.status(400).json({ error: 'Tahun, tipe, dan uraian APBP wajib diisi.' });
  const r = await db.insert(
    'INSERT INTO apbp_items (fiscal_year, type, code, name, budget_amount, realized_amount, notes, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [Number(fiscal_year), type, code, name, Number(budget_amount) || 0, Number(realized_amount) || 0, notes, Number(sort_order) || 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM apbp_items WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/apbp/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { fiscal_year, type, code = '', name, budget_amount = 0, realized_amount = 0, notes = '', sort_order = 0 } = req.body || {};
  await db.run(
    'UPDATE apbp_items SET fiscal_year = ?, type = ?, code = ?, name = ?, budget_amount = ?, realized_amount = ?, notes = ?, sort_order = ? WHERE id = ?',
    [Number(fiscal_year), type, code, name, Number(budget_amount) || 0, Number(realized_amount) || 0, notes, Number(sort_order) || 0, id]
  );
  res.json({ item: await db.get('SELECT * FROM apbp_items WHERE id = ?', [id]) });
}));
router.delete('/admin/apbp/:id', ah(async (req, res) => {
  await db.run('DELETE FROM apbp_items WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Item APBP dihapus.' });
}));

// Regulations
router.get('/admin/regulations', ah(async (req, res) => {
  res.json({ items: await db.all('SELECT * FROM regulations ORDER BY year DESC, id DESC') });
}));
router.post('/admin/regulations', ah(async (req, res) => {
  const { category = 'produk_hukum', doc_type, doc_number, year, title, description = '', file_url = '', published_date = '', is_published = 1 } = req.body || {};
  if (!doc_type || !doc_number || !title) return res.status(400).json({ error: 'Jenis, nomor, dan judul regulasi wajib diisi.' });
  const r = await db.insert(
    'INSERT INTO regulations (category, doc_type, doc_number, year, title, description, file_url, published_date, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [category, doc_type, doc_number, Number(year) || new Date().getFullYear(), title, description, file_url, published_date, is_published ? 1 : 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM regulations WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/regulations/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { category = 'produk_hukum', doc_type, doc_number, year, title, description = '', file_url = '', published_date = '', is_published = 1 } = req.body || {};
  await db.run(
    'UPDATE regulations SET category = ?, doc_type = ?, doc_number = ?, year = ?, title = ?, description = ?, file_url = ?, published_date = ?, is_published = ? WHERE id = ?',
    [category, doc_type, doc_number, Number(year) || new Date().getFullYear(), title, description, file_url, published_date, is_published ? 1 : 0, id]
  );
  res.json({ item: await db.get('SELECT * FROM regulations WHERE id = ?', [id]) });
}));
router.delete('/admin/regulations/:id', ah(async (req, res) => {
  await db.run('DELETE FROM regulations WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Regulasi dihapus.' });
}));

// Places / Wisata
router.get('/admin/places', ah(async (req, res) => {
  res.json({ items: await db.all('SELECT * FROM places ORDER BY id ASC') });
}));
router.post('/admin/places', ah(async (req, res) => {
  const { name, category = 'wisata', description = '', address = '', lat, lng, ticket_info = '', open_hours = '', image_url = '', is_published = 1 } = req.body || {};
  if (!name || lat === undefined || lng === undefined) return res.status(400).json({ error: 'Nama lokasi serta koordinat lat/lng wajib diisi.' });
  const r = await db.insert(
    'INSERT INTO places (name, category, description, address, lat, lng, ticket_info, open_hours, image_url, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [name, category, description, address, Number(lat), Number(lng), ticket_info, open_hours, image_url, is_published ? 1 : 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM places WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/places/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { name, category = 'wisata', description = '', address = '', lat, lng, ticket_info = '', open_hours = '', image_url = '', is_published = 1 } = req.body || {};
  await db.run(
    'UPDATE places SET name = ?, category = ?, description = ?, address = ?, lat = ?, lng = ?, ticket_info = ?, open_hours = ?, image_url = ?, is_published = ? WHERE id = ?',
    [name, category, description, address, Number(lat), Number(lng), ticket_info, open_hours, image_url, is_published ? 1 : 0, id]
  );
  res.json({ item: await db.get('SELECT * FROM places WHERE id = ?', [id]) });
}));
router.delete('/admin/places/:id', ah(async (req, res) => {
  await db.run('DELETE FROM places WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Lokasi dihapus.' });
}));

// Lapak UMKM
router.get('/admin/lapak', ah(async (req, res) => {
  const items = await db.all('SELECT * FROM lapak_products ORDER BY id DESC');
  res.json({ items: items.map((i) => ({ ...i, price: Number(i.price || 0) })) });
}));
router.post('/admin/lapak', ah(async (req, res) => {
  const { product_name, seller_name, seller_phone, price = 0, unit = 'pcs', category = 'Kuliner & Hasil Bumi', description = '', image_url = '/uploads/defaults/umkm-sample.svg', is_available = 1 } = req.body || {};
  if (!product_name || !seller_name || !seller_phone) return res.status(400).json({ error: 'Nama produk, penjual, dan nomor WA wajib diisi.' });
  const r = await db.insert(
    'INSERT INTO lapak_products (product_name, seller_name, seller_phone, price, unit, category, description, image_url, is_available) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [product_name, seller_name, seller_phone, Number(price) || 0, unit, category, description, image_url, is_available ? 1 : 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM lapak_products WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/lapak/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { product_name, seller_name, seller_phone, price = 0, unit = 'pcs', category = 'Kuliner & Hasil Bumi', description = '', image_url = '', is_available = 1 } = req.body || {};
  await db.run(
    'UPDATE lapak_products SET product_name = ?, seller_name = ?, seller_phone = ?, price = ?, unit = ?, category = ?, description = ?, image_url = ?, is_available = ? WHERE id = ?',
    [product_name, seller_name, seller_phone, Number(price) || 0, unit, category, description, image_url, is_available ? 1 : 0, id]
  );
  res.json({ item: await db.get('SELECT * FROM lapak_products WHERE id = ?', [id]) });
}));
router.delete('/admin/lapak/:id', ah(async (req, res) => {
  await db.run('DELETE FROM lapak_products WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Produk lapak dihapus.' });
}));

// Gallery
router.get('/admin/gallery/albums', ah(async (req, res) => {
  const [albums, photos] = await Promise.all([
    db.all('SELECT * FROM gallery_albums ORDER BY event_date DESC, id DESC'),
    db.all('SELECT * FROM gallery_photos ORDER BY sort_order ASC, id ASC'),
  ]);
  const map = {};
  for (const p of photos) {
    if (!map[p.album_id]) map[p.album_id] = [];
    map[p.album_id].push(p);
  }
  res.json({ items: albums.map((a) => ({ ...a, photos: map[a.id] || [] })) });
}));
router.post('/admin/gallery/albums', ah(async (req, res) => {
  const { title, description = '', cover_url = '/uploads/defaults/news-wisata.svg', event_date = '', is_published = 1 } = req.body || {};
  if (!title) return res.status(400).json({ error: 'Judul album wajib diisi.' });
  const r = await db.insert(
    'INSERT INTO gallery_albums (title, description, cover_url, event_date, is_published) VALUES (?, ?, ?, ?, ?)',
    [title, description, cover_url, event_date, is_published ? 1 : 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM gallery_albums WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/gallery/albums/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { title, description = '', cover_url = '', event_date = '', is_published = 1 } = req.body || {};
  await db.run(
    'UPDATE gallery_albums SET title = ?, description = ?, cover_url = ?, event_date = ?, is_published = ? WHERE id = ?',
    [title, description, cover_url, event_date, is_published ? 1 : 0, id]
  );
  res.json({ item: await db.get('SELECT * FROM gallery_albums WHERE id = ?', [id]) });
}));
router.delete('/admin/gallery/albums/:id', ah(async (req, res) => {
  await db.run('DELETE FROM gallery_albums WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Album galeri dihapus.' });
}));
router.post('/admin/gallery/photos', ah(async (req, res) => {
  const { album_id, caption = '', image_url, sort_order = 0 } = req.body || {};
  if (!album_id || !image_url) return res.status(400).json({ error: 'Album dan URL foto wajib diisi.' });
  const r = await db.insert(
    'INSERT INTO gallery_photos (album_id, caption, image_url, sort_order) VALUES (?, ?, ?, ?)',
    [Number(album_id), caption, image_url, Number(sort_order) || 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM gallery_photos WHERE id = ?', [r.lastInsertRowid]) });
}));
router.delete('/admin/gallery/photos/:id', ah(async (req, res) => {
  await db.run('DELETE FROM gallery_photos WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Foto dihapus.' });
}));

// Letter Types & Service Requests
router.get('/admin/letter-types', ah(async (req, res) => {
  res.json({ items: await db.all('SELECT * FROM letter_types ORDER BY id ASC') });
}));
router.post('/admin/letter-types', ah(async (req, res) => {
  const { code, name, description = '', requirements = [], template_body = '', is_active = 1 } = req.body || {};
  if (!code || !name) return res.status(400).json({ error: 'Kode dan nama jenis surat wajib diisi.' });
  const reqJson = Array.isArray(requirements) ? JSON.stringify(requirements) : String(requirements || '[]');
  const r = await db.insert(
    'INSERT INTO letter_types (code, name, description, requirements, template_body, is_active) VALUES (?, ?, ?, ?, ?, ?)',
    [code, name, description, reqJson, template_body, is_active ? 1 : 0]
  );
  res.status(201).json({ item: await db.get('SELECT * FROM letter_types WHERE id = ?', [r.lastInsertRowid]) });
}));
router.put('/admin/letter-types/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { code, name, description = '', requirements = [], template_body = '', is_active = 1 } = req.body || {};
  const reqJson = Array.isArray(requirements) ? JSON.stringify(requirements) : String(requirements || '[]');
  await db.run(
    'UPDATE letter_types SET code = ?, name = ?, description = ?, requirements = ?, template_body = ?, is_active = ? WHERE id = ?',
    [code, name, description, reqJson, template_body, is_active ? 1 : 0, id]
  );
  res.json({ item: await db.get('SELECT * FROM letter_types WHERE id = ?', [id]) });
}));
router.delete('/admin/letter-types/:id', ah(async (req, res) => {
  await db.run('DELETE FROM letter_types WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Jenis surat dihapus.' });
}));

router.get('/admin/service-requests', ah(async (req, res) => {
  const items = await db.all(`
    SELECT sr.*, lt.name AS letter_name, lt.code AS letter_code, lt.template_body
    FROM service_requests sr
    JOIN letter_types lt ON lt.id = sr.letter_type_id
    ORDER BY sr.created_at DESC, sr.id DESC
  `);
  res.json({ items });
}));
router.put('/admin/service-requests/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { status, letter_number = '', admin_notes = '' } = req.body || {};
  await db.run(
    'UPDATE service_requests SET status = ?, letter_number = ?, admin_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [status, letter_number, admin_notes, id]
  );
  const item = await db.get(
    `SELECT sr.*, lt.name AS letter_name, lt.code AS letter_code, lt.template_body
     FROM service_requests sr JOIN letter_types lt ON lt.id = sr.letter_type_id WHERE sr.id = ?`,
    [id]
  );
  res.json({ item });
}));
router.delete('/admin/service-requests/:id', ah(async (req, res) => {
  await db.run('DELETE FROM service_requests WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Permohonan surat dihapus.' });
}));

// Complaints
router.get('/admin/complaints', ah(async (req, res) => {
  res.json({ items: await db.all('SELECT * FROM complaints ORDER BY created_at DESC, id DESC') });
}));
router.put('/admin/complaints/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const { status, admin_response = '' } = req.body || {};
  await db.run(
    'UPDATE complaints SET status = ?, admin_response = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [status, admin_response, id]
  );
  res.json({ item: await db.get('SELECT * FROM complaints WHERE id = ?', [id]) });
}));
router.delete('/admin/complaints/:id', ah(async (req, res) => {
  await db.run('DELETE FROM complaints WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Pengaduan dihapus.' });
}));

// Polls
router.get('/admin/polls', ah(async (req, res) => {
  const [polls, options] = await Promise.all([
    db.all('SELECT * FROM polls ORDER BY id DESC'),
    db.all('SELECT * FROM poll_options ORDER BY id ASC'),
  ]);
  const byPoll = {};
  for (const o of options) {
    if (!byPoll[o.poll_id]) byPoll[o.poll_id] = [];
    byPoll[o.poll_id].push(o);
  }
  res.json({ items: polls.map((p) => ({ ...p, options: byPoll[p.id] || [] })) });
}));
router.post('/admin/polls', ah(async (req, res) => {
  const { question, is_active = 1, options = [] } = req.body || {};
  if (!question || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ error: 'Pertanyaan polling dan minimal 2 opsi wajib diisi.' });
  }
  let pollId = null;
  await db.transaction(async (tx) => {
    if (is_active) await tx.run('UPDATE polls SET is_active = 0');
    const r = await tx.insert('INSERT INTO polls (question, is_active) VALUES (?, ?)', [question, is_active ? 1 : 0]);
    pollId = r.lastInsertRowid;
    for (const label of options) {
      if (String(label).trim()) {
        await tx.run('INSERT INTO poll_options (poll_id, label, votes) VALUES (?, ?, 0)', [pollId, String(label).trim()]);
      }
    }
  });
  res.status(201).json({ id: pollId });
}));
router.put('/admin/polls/:id/activate', ah(async (req, res) => {
  const id = Number(req.params.id);
  await db.transaction(async (tx) => {
    await tx.run('UPDATE polls SET is_active = 0');
    await tx.run('UPDATE polls SET is_active = 1 WHERE id = ?', [id]);
  });
  res.json({ message: 'Polling diaktifkan.' });
}));
router.delete('/admin/polls/:id', ah(async (req, res) => {
  await db.run('DELETE FROM polls WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Polling dihapus.' });
}));

// Guestbook
router.get('/admin/guestbook', ah(async (req, res) => {
  res.json({ items: await db.all('SELECT * FROM guestbook ORDER BY visit_date DESC, id DESC') });
}));
router.delete('/admin/guestbook/:id', ah(async (req, res) => {
  await db.run('DELETE FROM guestbook WHERE id = ?', [Number(req.params.id)]);
  res.json({ message: 'Catatan buku tamu dihapus.' });
}));

// Admin Users Management
router.get('/admin/users', ah(async (req, res) => {
  const users = await db.all('SELECT id, username, full_name, email, role, created_at FROM users ORDER BY id ASC');
  res.json({ items: users });
}));
router.post('/admin/users', ah(async (req, res) => {
  const { username, full_name, email = '', role = 'operator', password } = req.body || {};
  if (!username || !full_name || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Username, nama lengkap, dan password (min 6 karakter) wajib diisi.' });
  }
  const exists = await db.get('SELECT id FROM users WHERE username = ?', [String(username).trim()]);
  if (exists) return res.status(409).json({ error: 'Username sudah digunakan.' });

  const r = await db.insert(
    'INSERT INTO users (username, full_name, email, role, password_hash) VALUES (?, ?, ?, ?, ?)',
    [String(username).trim(), String(full_name).trim(), String(email).trim(), role, hashPassword(String(password))]
  );
  res.status(201).json({
    item: await db.get('SELECT id, username, full_name, email, role, created_at FROM users WHERE id = ?', [r.lastInsertRowid]),
  });
}));
router.delete('/admin/users/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  if (id === Number(req.admin.id)) {
    return res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang login.' });
  }
  await db.run('DELETE FROM users WHERE id = ?', [id]);
  res.json({ message: 'Akun admin dihapus.' });
}));

module.exports = router;
