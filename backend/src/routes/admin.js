const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const { db, getAllSettings, upsertSetting } = require('../db');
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

const UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.bin';
    const base = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .slice(0, 40);
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// ==================== AUTH ROUTES ====================
router.post('/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username dan password wajib diisi.' });
  }
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username).trim());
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
});

router.post('/auth/logout', (req, res) => {
  res.clearCookie(TOKEN_COOKIE_NAME);
  res.json({ message: 'Logout berhasil.' });
});

router.get('/auth/me', requireAdmin, (req, res) => {
  const user = db
    .prepare('SELECT id, username, full_name, email, role, created_at FROM users WHERE id = ?')
    .get(req.admin.id);
  if (!user) return res.status(401).json({ error: 'Akun tidak ditemukan.' });
  res.json({ user });
});

router.put('/auth/profile', requireAdmin, (req, res) => {
  const { full_name, email, current_password, new_password } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.admin.id);
  if (!user) return res.status(404).json({ error: 'User tidak ditemukan.' });

  if (new_password) {
    if (!current_password || !verifyPassword(String(current_password), user.password_hash)) {
      return res.status(400).json({ error: 'Password saat ini tidak sesuai.' });
    }
    if (String(new_password).length < 6) {
      return res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
    }
    db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
      hashPassword(String(new_password)),
      user.id
    );
  }

  db.prepare("UPDATE users SET full_name = ?, email = ?, updated_at = datetime('now') WHERE id = ?").run(
    full_name ? String(full_name).trim() : user.full_name,
    email !== undefined ? String(email).trim() : user.email,
    user.id
  );

  const updated = db.prepare('SELECT id, username, full_name, email, role FROM users WHERE id = ?').get(user.id);
  res.json({ user: updated, message: 'Profil admin berhasil diperbarui.' });
});

// ==================== PROTECTED ADMIN ROUTES ====================
router.use('/admin', requireAdmin);

router.get('/admin/dashboard', (req, res) => {
  const articlesCount = db.prepare('SELECT COUNT(*) AS c FROM articles').get().c;
  const officialsCount = db.prepare('SELECT COUNT(*) AS c FROM officials WHERE is_active = 1').get().c;
  const pendingLetters = db.prepare("SELECT COUNT(*) AS c FROM service_requests WHERE status IN ('menunggu','diproses')").get().c;
  const openComplaints = db.prepare("SELECT COUNT(*) AS c FROM complaints WHERE status != 'selesai'").get().c;
  const lapakCount = db.prepare('SELECT COUNT(*) AS c FROM lapak_products').get().c;
  const placesCount = db.prepare('SELECT COUNT(*) AS c FROM places').get().c;
  const albumsCount = db.prepare('SELECT COUNT(*) AS c FROM gallery_albums').get().c;

  const popTotals = db.prepare('SELECT COALESCE(SUM(male_count + female_count), 0) AS total_pop, COALESCE(SUM(kk_count), 0) AS total_kk, COUNT(*) AS hamlets FROM hamlets').get();

  const latestRequests = db.prepare(`
    SELECT sr.*, lt.name AS letter_name
    FROM service_requests sr
    JOIN letter_types lt ON lt.id = sr.letter_type_id
    ORDER BY sr.created_at DESC LIMIT 5
  `).all();
  const latestComplaints = db.prepare('SELECT * FROM complaints ORDER BY created_at DESC LIMIT 5').all();

  const latestYearRow = db.prepare('SELECT MAX(fiscal_year) AS y FROM apbp_items').get();
  const fiscalYear = latestYearRow?.y || new Date().getFullYear();
  const apbpTotals = db.prepare(`
    SELECT type, COALESCE(SUM(budget_amount), 0) AS budget, COALESCE(SUM(realized_amount), 0) AS realized
    FROM apbp_items WHERE fiscal_year = ? GROUP BY type
  `).all(fiscalYear);

  res.json({
    counts: {
      articles: articlesCount,
      officials: officialsCount,
      pending_letters: pendingLetters,
      open_complaints: openComplaints,
      lapak: lapakCount,
      places: placesCount,
      albums: albumsCount,
      population: popTotals.total_pop,
      kk: popTotals.total_kk,
      hamlets: popTotals.hamlets,
    },
    apbp: { fiscal_year: fiscalYear, totals: apbpTotals },
    latestRequests,
    latestComplaints,
  });
});

// Upload file
router.post('/admin/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Tidak ada file yang diunggah.' });
  }
  res.json({
    url: `/uploads/${req.file.filename}`,
    filename: req.file.originalname,
    size: req.file.size,
  });
});

// Settings (All-in-one configuration)
router.get('/admin/settings', (req, res) => {
  res.json({ settings: getAllSettings() });
});

router.put('/admin/settings', (req, res) => {
  const { settings, category = 'general' } = req.body || {};
  if (!settings || typeof settings !== 'object') {
    return res.status(400).json({ error: 'Format settings tidak valid.' });
  }
  db.exec('BEGIN');
  try {
    for (const [key, value] of Object.entries(settings)) {
      upsertSetting(key, value, category);
    }
    db.exec('COMMIT');
    res.json({ settings: getAllSettings(), message: 'Semua pengaturan website pekon berhasil disimpan.' });
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
});

// Announcements
router.get('/admin/announcements', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM announcements ORDER BY sort_order ASC, id DESC').all() });
});
router.post('/admin/announcements', (req, res) => {
  const { title, content, link_url = '', is_active = 1, sort_order = 0 } = req.body || {};
  if (!title || !content) return res.status(400).json({ error: 'Judul dan isi info wajib diisi.' });
  const r = db.prepare('INSERT INTO announcements (title, content, link_url, is_active, sort_order) VALUES (?, ?, ?, ?, ?)').run(
    title, content, link_url, is_active ? 1 : 0, Number(sort_order) || 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM announcements WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/announcements/:id', (req, res) => {
  const { title, content, link_url = '', is_active = 1, sort_order = 0 } = req.body || {};
  db.prepare('UPDATE announcements SET title = ?, content = ?, link_url = ?, is_active = ?, sort_order = ? WHERE id = ?').run(
    title, content, link_url, is_active ? 1 : 0, Number(sort_order) || 0, req.params.id
  );
  res.json({ item: db.prepare('SELECT * FROM announcements WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/announcements/:id', (req, res) => {
  db.prepare('DELETE FROM announcements WHERE id = ?').run(req.params.id);
  res.json({ message: 'Sekilas info dihapus.' });
});

// Articles
router.get('/admin/articles', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM articles ORDER BY published_at DESC, id DESC').all() });
});
router.post('/admin/articles', (req, res) => {
  const { title, category = 'Berita Pekon', excerpt, content, image_url = '', author_name = 'Admin Pekon', is_featured = 0, is_published = 1, published_at } = req.body || {};
  if (!title || !content) return res.status(400).json({ error: 'Judul dan isi artikel wajib diisi.' });
  let slug = slugify(title) || `artikel-${Date.now()}`;
  const exists = db.prepare('SELECT id FROM articles WHERE slug = ?').get(slug);
  if (exists) slug = `${slug}-${Date.now().toString().slice(-4)}`;

  const cleanExcerpt = excerpt && excerpt.trim() ? excerpt.trim() : String(content).replace(/\s+/g, ' ').slice(0, 160);
  const r = db.prepare(`
    INSERT INTO articles (title, slug, category, excerpt, content, image_url, author_name, is_featured, is_published, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')))
  `).run(title, slug, category, cleanExcerpt, content, image_url, author_name, is_featured ? 1 : 0, is_published ? 1 : 0, published_at || null);
  res.status(201).json({ item: db.prepare('SELECT * FROM articles WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/articles/:id', (req, res) => {
  const { title, category, excerpt, content, image_url = '', author_name = 'Admin Pekon', is_featured = 0, is_published = 1, published_at } = req.body || {};
  const existing = db.prepare('SELECT * FROM articles WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Artikel tidak ditemukan.' });
  const cleanExcerpt = excerpt && excerpt.trim() ? excerpt.trim() : String(content || existing.content).replace(/\s+/g, ' ').slice(0, 160);
  db.prepare(`
    UPDATE articles SET title = ?, category = ?, excerpt = ?, content = ?, image_url = ?, author_name = ?, is_featured = ?, is_published = ?, published_at = COALESCE(?, published_at), updated_at = datetime('now')
    WHERE id = ?
  `).run(title, category, cleanExcerpt, content, image_url, author_name, is_featured ? 1 : 0, is_published ? 1 : 0, published_at || null, req.params.id);
  res.json({ item: db.prepare('SELECT * FROM articles WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/articles/:id', (req, res) => {
  db.prepare('DELETE FROM articles WHERE id = ?').run(req.params.id);
  res.json({ message: 'Artikel dihapus.' });
});

// Officials
router.get('/admin/officials', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM officials ORDER BY sort_order ASC, id ASC').all() });
});
router.post('/admin/officials', (req, res) => {
  const { name, nip_niap = '', position, group_type = 'pemerintah', bio = '', phone = '', photo_url = '/uploads/defaults/avatar-staff.svg', sort_order = 0, is_active = 1 } = req.body || {};
  if (!name || !position) return res.status(400).json({ error: 'Nama dan jabatan aparatur wajib diisi.' });
  const r = db.prepare('INSERT INTO officials (name, nip_niap, position, group_type, bio, phone, photo_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    name, nip_niap, position, group_type, bio, phone, photo_url, Number(sort_order) || 0, is_active ? 1 : 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM officials WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/officials/:id', (req, res) => {
  const { name, nip_niap = '', position, group_type = 'pemerintah', bio = '', phone = '', photo_url = '', sort_order = 0, is_active = 1 } = req.body || {};
  db.prepare('UPDATE officials SET name = ?, nip_niap = ?, position = ?, group_type = ?, bio = ?, phone = ?, photo_url = ?, sort_order = ?, is_active = ? WHERE id = ?').run(
    name, nip_niap, position, group_type, bio, phone, photo_url, Number(sort_order) || 0, is_active ? 1 : 0, req.params.id
  );
  res.json({ item: db.prepare('SELECT * FROM officials WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/officials/:id', (req, res) => {
  db.prepare('DELETE FROM officials WHERE id = ?').run(req.params.id);
  res.json({ message: 'Data aparatur dihapus.' });
});

// Institutions
router.get('/admin/institutions', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM institutions ORDER BY sort_order ASC, id ASC').all() });
});
router.post('/admin/institutions', (req, res) => {
  const { name, short_name = '', leader_name = '', member_count = 0, description = '', programs = '', image_url = '', sort_order = 0, is_active = 1 } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Nama lembaga wajib diisi.' });
  const r = db.prepare('INSERT INTO institutions (name, short_name, leader_name, member_count, description, programs, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    name, short_name, leader_name, Number(member_count) || 0, description, programs, image_url, Number(sort_order) || 0, is_active ? 1 : 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM institutions WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/institutions/:id', (req, res) => {
  const { name, short_name = '', leader_name = '', member_count = 0, description = '', programs = '', image_url = '', sort_order = 0, is_active = 1 } = req.body || {};
  db.prepare('UPDATE institutions SET name = ?, short_name = ?, leader_name = ?, member_count = ?, description = ?, programs = ?, image_url = ?, sort_order = ?, is_active = ? WHERE id = ?').run(
    name, short_name, leader_name, Number(member_count) || 0, description, programs, image_url, Number(sort_order) || 0, is_active ? 1 : 0, req.params.id
  );
  res.json({ item: db.prepare('SELECT * FROM institutions WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/institutions/:id', (req, res) => {
  db.prepare('DELETE FROM institutions WHERE id = ?').run(req.params.id);
  res.json({ message: 'Lembaga dihapus.' });
});

// Hamlets (Pemangku)
router.get('/admin/hamlets', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM hamlets ORDER BY sort_order ASC, id ASC').all() });
});
router.post('/admin/hamlets', (req, res) => {
  const { name, head_name, rt_count = 0, kk_count = 0, male_count = 0, female_count = 0, area_ha = 0, description = '', sort_order = 0 } = req.body || {};
  if (!name || !head_name) return res.status(400).json({ error: 'Nama pemangku dan kepala pemangku wajib diisi.' });
  const r = db.prepare('INSERT INTO hamlets (name, head_name, rt_count, kk_count, male_count, female_count, area_ha, description, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    name, head_name, Number(rt_count) || 0, Number(kk_count) || 0, Number(male_count) || 0, Number(female_count) || 0, Number(area_ha) || 0, description, Number(sort_order) || 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM hamlets WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/hamlets/bulk', (req, res) => {
  const { items } = req.body || {};
  if (!Array.isArray(items)) return res.status(400).json({ error: 'Format items tidak valid.' });
  const stmt = db.prepare('UPDATE hamlets SET name = ?, head_name = ?, rt_count = ?, kk_count = ?, male_count = ?, female_count = ?, area_ha = ?, description = ?, sort_order = ? WHERE id = ?');
  db.exec('BEGIN');
  try {
    for (const h of items) {
      if (!h.id) continue;
      stmt.run(
        String(h.name || '').trim(),
        String(h.head_name || '').trim(),
        Number(h.rt_count) || 0,
        Number(h.kk_count) || 0,
        Number(h.male_count) || 0,
        Number(h.female_count) || 0,
        Number(h.area_ha) || 0,
        h.description || '',
        Number(h.sort_order) || 0,
        Number(h.id)
      );
    }
    db.exec('COMMIT');
    res.json({ items: db.prepare('SELECT * FROM hamlets ORDER BY sort_order ASC, id ASC').all(), message: 'Semua data pemangku berhasil diperbarui ke database.' });
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
});
router.put('/admin/hamlets/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID pemangku tidak valid.' });
  }
  const { name, head_name, rt_count = 0, kk_count = 0, male_count = 0, female_count = 0, area_ha = 0, description = '', sort_order = 0 } = req.body || {};
  db.prepare('UPDATE hamlets SET name = ?, head_name = ?, rt_count = ?, kk_count = ?, male_count = ?, female_count = ?, area_ha = ?, description = ?, sort_order = ? WHERE id = ?').run(
    name, head_name, Number(rt_count) || 0, Number(kk_count) || 0, Number(male_count) || 0, Number(female_count) || 0, Number(area_ha) || 0, description, Number(sort_order) || 0, id
  );
  res.json({ item: db.prepare('SELECT * FROM hamlets WHERE id = ?').get(id) });
});

router.delete('/admin/hamlets/:id', (req, res) => {
  db.prepare('DELETE FROM hamlets WHERE id = ?').run(req.params.id);
  res.json({ message: 'Data pemangku dihapus.' });
});

// Population Stats
router.get('/admin/population-stats', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM population_stats ORDER BY category ASC, sort_order ASC, id ASC').all() });
});
router.post('/admin/population-stats', (req, res) => {
  const { category, label, male_count = 0, female_count = 0, sort_order = 0 } = req.body || {};
  if (!category || !label) return res.status(400).json({ error: 'Kategori dan label statistik wajib diisi.' });
  const m = Number(male_count) || 0;
  const f = Number(female_count) || 0;
  const r = db.prepare('INSERT INTO population_stats (category, label, male_count, female_count, total_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)').run(
    category, label, m, f, m + f, Number(sort_order) || 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM population_stats WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/population-stats/bulk', (req, res) => {
  const { items } = req.body || {};
  if (!Array.isArray(items)) return res.status(400).json({ error: 'Format items tidak valid.' });
  const stmt = db.prepare('UPDATE population_stats SET label = ?, male_count = ?, female_count = ?, total_count = ?, sort_order = ? WHERE id = ?');
  db.exec('BEGIN');
  try {
    for (const row of items) {
      const m = Number(row.male_count) || 0;
      const f = Number(row.female_count) || 0;
      stmt.run(row.label, m, f, m + f, Number(row.sort_order) || 0, row.id);
    }
    db.exec('COMMIT');
    res.json({ items: db.prepare('SELECT * FROM population_stats ORDER BY category ASC, sort_order ASC, id ASC').all(), message: 'Semua data statistik berhasil diperbarui.' });
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
});
router.post('/admin/population-stats/sync-gender', (req, res) => {
  const sums = db.prepare('SELECT COALESCE(SUM(male_count), 0) AS m, COALESCE(SUM(female_count), 0) AS f FROM hamlets').get();
  db.exec('BEGIN');
  try {
    db.prepare("DELETE FROM population_stats WHERE category = 'jenis_kelamin'").run();
    const ins = db.prepare('INSERT INTO population_stats (category, label, male_count, female_count, total_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)');
    ins.run('jenis_kelamin', 'Laki-Laki', sums.m, 0, sums.m, 1);
    ins.run('jenis_kelamin', 'Perempuan', 0, sums.f, sums.f, 2);
    db.exec('COMMIT');
    res.json({
      items: db.prepare('SELECT * FROM population_stats ORDER BY category ASC, sort_order ASC, id ASC').all(),
      message: `Statistik Jenis Kelamin disinkronkan (L: ${sums.m}, P: ${sums.f}).`,
    });
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
});
router.put('/admin/population-stats/:id', (req, res) => {
  const { category, label, male_count = 0, female_count = 0, sort_order = 0 } = req.body || {};
  const m = Number(male_count) || 0;
  const f = Number(female_count) || 0;
  db.prepare('UPDATE population_stats SET category = ?, label = ?, male_count = ?, female_count = ?, total_count = ?, sort_order = ? WHERE id = ?').run(
    category, label, m, f, m + f, Number(sort_order) || 0, req.params.id
  );
  res.json({ item: db.prepare('SELECT * FROM population_stats WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/population-stats/:id', (req, res) => {
  db.prepare('DELETE FROM population_stats WHERE id = ?').run(req.params.id);
  res.json({ message: 'Data statistik dihapus.' });
});

// ==================== RESIDENTS (DATA PENDUDUK PER JIWA -> AUTO-SYNC KE DATA PEKON) ====================
router.get('/admin/residents', (req, res) => {
  const { q = '', hamlet_id = '', gender = '', status = '' } = req.query;
  const where = ['1=1'];
  const params = [];

  if (q && String(q).trim()) {
    const kw = `%${String(q).trim()}%`;
    where.push('(r.nik LIKE ? OR r.kk_number LIKE ? OR r.full_name LIKE ?)');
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

  const items = db.prepare(`
    SELECT r.*, h.name AS hamlet_name
    FROM residents r
    LEFT JOIN hamlets h ON h.id = r.hamlet_id
    WHERE ${where.join(' AND ')}
    ORDER BY r.id DESC
  `).all(...params);

  const summary = db.prepare(`
    SELECT
      COUNT(*) AS total_all,
      SUM(CASE WHEN status = 'aktif' THEN 1 ELSE 0 END) AS total_aktif,
      SUM(CASE WHEN status = 'aktif' AND gender = 'Laki-Laki' THEN 1 ELSE 0 END) AS total_male,
      SUM(CASE WHEN status = 'aktif' AND gender = 'Perempuan' THEN 1 ELSE 0 END) AS total_female,
      COUNT(DISTINCT CASE WHEN status = 'aktif' THEN kk_number END) AS total_kk
    FROM residents
  `).get();

  res.json({ items, summary });
});

router.post('/admin/residents', (req, res) => {
  const b = req.body || {};
  const nik = String(b.nik || '').replace(/\D/g, '');
  const kk_number = String(b.kk_number || '').replace(/\D/g, '');
  const full_name = String(b.full_name || '').trim();
  const hamlet_id = Number(b.hamlet_id);

  if (!/^\d{16}$/.test(nik)) {
    return res.status(400).json({ error: 'NIK wajib terdiri dari 16 digit angka.' });
  }
  if (!/^\d{16}$/.test(kk_number)) {
    return res.status(400).json({ error: 'Nomor KK wajib terdiri dari 16 digit angka.' });
  }
  if (!full_name || !hamlet_id) {
    return res.status(400).json({ error: 'Nama Lengkap dan Pemangku wajib diisi.' });
  }

  const exists = db.prepare('SELECT id FROM residents WHERE nik = ?').get(nik);
  if (exists) {
    return res.status(409).json({ error: `NIK ${nik} sudah terdaftar di database penduduk.` });
  }

  const r = db.prepare(`
    INSERT INTO residents (
      nik, kk_number, full_name, hamlet_id, rt, gender, birth_place, birth_date,
      religion, education, occupation, citizenship, marital_status, family_role, phone, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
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
    b.status || 'aktif'
  );

  let syncResult = null;
  if (b.auto_sync !== false) {
    syncResult = syncPekonDataFromResidents();
  }

  res.status(201).json({
    item: db.prepare('SELECT r.*, h.name AS hamlet_name FROM residents r LEFT JOIN hamlets h ON h.id = r.hamlet_id WHERE r.id = ?').get(r.lastInsertRowid),
    syncResult,
    message: 'Data penduduk ditambahkan dan statistik Data Pekon otomatis diperbarui.',
  });
});

router.put('/admin/residents/:id', (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  const nik = String(b.nik || '').replace(/\D/g, '');
  const kk_number = String(b.kk_number || '').replace(/\D/g, '');
  const full_name = String(b.full_name || '').trim();
  const hamlet_id = Number(b.hamlet_id);

  if (!/^\d{16}$/.test(nik)) {
    return res.status(400).json({ error: 'NIK wajib terdiri dari 16 digit angka.' });
  }
  if (!/^\d{16}$/.test(kk_number)) {
    return res.status(400).json({ error: 'Nomor KK wajib terdiri dari 16 digit angka.' });
  }
  if (!full_name || !hamlet_id) {
    return res.status(400).json({ error: 'Nama Lengkap dan Pemangku wajib diisi.' });
  }

  const dup = db.prepare('SELECT id FROM residents WHERE nik = ? AND id != ?').get(nik, id);
  if (dup) {
    return res.status(409).json({ error: `NIK ${nik} sudah digunakan penduduk lain.` });
  }

  db.prepare(`
    UPDATE residents SET
      nik = ?, kk_number = ?, full_name = ?, hamlet_id = ?, rt = ?, gender = ?,
      birth_place = ?, birth_date = ?, religion = ?, education = ?, occupation = ?,
      citizenship = ?, marital_status = ?, family_role = ?, phone = ?, status = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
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
    id
  );

  let syncResult = null;
  if (b.auto_sync !== false) {
    syncResult = syncPekonDataFromResidents();
  }

  res.json({
    item: db.prepare('SELECT r.*, h.name AS hamlet_name FROM residents r LEFT JOIN hamlets h ON h.id = r.hamlet_id WHERE r.id = ?').get(id),
    syncResult,
    message: 'Data penduduk diperbarui dan statistik Data Pekon otomatis disinkronkan.',
  });
});

router.delete('/admin/residents/:id', (req, res) => {
  db.prepare('DELETE FROM residents WHERE id = ?').run(Number(req.params.id));
  const remaining = db.prepare('SELECT COUNT(*) AS c FROM residents').get().c;
  let syncResult = null;
  if (remaining > 0 || req.query.sync === '1') {
    syncResult = syncPekonDataFromResidents();
  }
  res.json({ message: 'Data penduduk dihapus.', syncResult });
});

router.post('/admin/residents/import', (req, res) => {
  const { items } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Tidak ada baris data penduduk untuk diimpor.' });
  }

  const hamlets = db.prepare('SELECT id, name FROM hamlets ORDER BY sort_order ASC, id ASC').all();
  const defaultHamletId = hamlets[0]?.id;
  if (!defaultHamletId) {
    return res.status(400).json({ error: 'Tambahkan minimal 1 data Pemangku terlebih dahulu.' });
  }

  const findHamletId = (val) => {
    if (!val) return defaultHamletId;
    const str = String(val).trim().toLowerCase();
    const byId = hamlets.find((h) => String(h.id) === str);
    if (byId) return byId.id;
    const byName = hamlets.find((h) => h.name.toLowerCase().includes(str));
    return byName ? byName.id : defaultHamletId;
  };

  const stmt = db.prepare(`
    INSERT INTO residents (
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
      updated_at = datetime('now')
  `);

  let imported = 0;
  db.exec('BEGIN');
  try {
    for (const row of items) {
      const nik = String(row.nik || '').replace(/\D/g, '');
      const kk = String(row.kk_number || nik).replace(/\D/g, '');
      const name = String(row.full_name || '').trim();
      if (!/^\d{16}$/.test(nik) || !name) continue;
      stmt.run(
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
        row.status || 'aktif'
      );
      imported++;
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const syncResult = syncPekonDataFromResidents();
  res.json({ imported, syncResult, message: `${imported} data penduduk berhasil diimpor dan Data Pekon otomatis diperbarui!` });
});

router.post('/admin/residents/sync', (req, res) => {
  const syncResult = syncPekonDataFromResidents();
  res.json({
    syncResult,
    message: `Berhasil menghitung & menyinkronkan ${syncResult.total_active_residents} penduduk aktif ke seluruh data wilayah & statistik Data Pekon.`,
  });
});

// Prayer Times API Search & Sync
router.get('/admin/prayer-cities', async (req, res, next) => {
  try {
    const items = await searchPrayerCities(req.query.q || '');
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/prayer-sync', async (req, res, next) => {
  try {
    const { mode, city_id, city_name } = req.body || {};
    const settings = getAllSettings();
    const current = settings.prayer_config || {};
    const nextConfig = {
      mode: mode || current.mode || 'auto',
      city_id: city_id !== undefined ? String(city_id) : (current.city_id || ''),
      city_name: city_name !== undefined ? String(city_name) : (current.city_name || ''),
    };
    upsertSetting('prayer_config', nextConfig, 'modules');
    const prayerTimes = await getAutomaticPrayerTimes({ forceRefresh: true });
    res.json({ prayer_config: nextConfig, prayerTimes, message: 'Jadwal sholat berhasil disinkronkan sesuai wilayah!' });
  } catch (err) {
    next(err);
  }
});

// APBP
router.get('/admin/apbp', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM apbp_items ORDER BY fiscal_year DESC, type ASC, sort_order ASC, id ASC').all() });
});
router.post('/admin/apbp', (req, res) => {
  const { fiscal_year, type, code = '', name, budget_amount = 0, realized_amount = 0, notes = '', sort_order = 0 } = req.body || {};
  if (!fiscal_year || !type || !name) return res.status(400).json({ error: 'Tahun, tipe, dan uraian APBP wajib diisi.' });
  const r = db.prepare('INSERT INTO apbp_items (fiscal_year, type, code, name, budget_amount, realized_amount, notes, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
    Number(fiscal_year), type, code, name, Number(budget_amount) || 0, Number(realized_amount) || 0, notes, Number(sort_order) || 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM apbp_items WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/apbp/:id', (req, res) => {
  const { fiscal_year, type, code = '', name, budget_amount = 0, realized_amount = 0, notes = '', sort_order = 0 } = req.body || {};
  db.prepare('UPDATE apbp_items SET fiscal_year = ?, type = ?, code = ?, name = ?, budget_amount = ?, realized_amount = ?, notes = ?, sort_order = ? WHERE id = ?').run(
    Number(fiscal_year), type, code, name, Number(budget_amount) || 0, Number(realized_amount) || 0, notes, Number(sort_order) || 0, req.params.id
  );
  res.json({ item: db.prepare('SELECT * FROM apbp_items WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/apbp/:id', (req, res) => {
  db.prepare('DELETE FROM apbp_items WHERE id = ?').run(req.params.id);
  res.json({ message: 'Item APBP dihapus.' });
});

// Regulations
router.get('/admin/regulations', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM regulations ORDER BY year DESC, id DESC').all() });
});
router.post('/admin/regulations', (req, res) => {
  const { category = 'produk_hukum', doc_type, doc_number, year, title, description = '', file_url = '', published_date = '', is_published = 1 } = req.body || {};
  if (!doc_type || !doc_number || !title) return res.status(400).json({ error: 'Jenis, nomor, dan judul regulasi wajib diisi.' });
  const r = db.prepare('INSERT INTO regulations (category, doc_type, doc_number, year, title, description, file_url, published_date, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    category, doc_type, doc_number, Number(year) || new Date().getFullYear(), title, description, file_url, published_date, is_published ? 1 : 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM regulations WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/regulations/:id', (req, res) => {
  const { category = 'produk_hukum', doc_type, doc_number, year, title, description = '', file_url = '', published_date = '', is_published = 1 } = req.body || {};
  db.prepare('UPDATE regulations SET category = ?, doc_type = ?, doc_number = ?, year = ?, title = ?, description = ?, file_url = ?, published_date = ?, is_published = ? WHERE id = ?').run(
    category, doc_type, doc_number, Number(year) || new Date().getFullYear(), title, description, file_url, published_date, is_published ? 1 : 0, req.params.id
  );
  res.json({ item: db.prepare('SELECT * FROM regulations WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/regulations/:id', (req, res) => {
  db.prepare('DELETE FROM regulations WHERE id = ?').run(req.params.id);
  res.json({ message: 'Regulasi dihapus.' });
});

// Places / Wisata
router.get('/admin/places', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM places ORDER BY id ASC').all() });
});
router.post('/admin/places', (req, res) => {
  const { name, category = 'wisata', description = '', address = '', lat, lng, ticket_info = '', open_hours = '', image_url = '', is_published = 1 } = req.body || {};
  if (!name || lat === undefined || lng === undefined) return res.status(400).json({ error: 'Nama lokasi serta koordinat lat/lng wajib diisi.' });
  const r = db.prepare('INSERT INTO places (name, category, description, address, lat, lng, ticket_info, open_hours, image_url, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    name, category, description, address, Number(lat), Number(lng), ticket_info, open_hours, image_url, is_published ? 1 : 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM places WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/places/:id', (req, res) => {
  const { name, category = 'wisata', description = '', address = '', lat, lng, ticket_info = '', open_hours = '', image_url = '', is_published = 1 } = req.body || {};
  db.prepare('UPDATE places SET name = ?, category = ?, description = ?, address = ?, lat = ?, lng = ?, ticket_info = ?, open_hours = ?, image_url = ?, is_published = ? WHERE id = ?').run(
    name, category, description, address, Number(lat), Number(lng), ticket_info, open_hours, image_url, is_published ? 1 : 0, req.params.id
  );
  res.json({ item: db.prepare('SELECT * FROM places WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/places/:id', (req, res) => {
  db.prepare('DELETE FROM places WHERE id = ?').run(req.params.id);
  res.json({ message: 'Lokasi dihapus.' });
});

// Lapak UMKM
router.get('/admin/lapak', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM lapak_products ORDER BY id DESC').all() });
});
router.post('/admin/lapak', (req, res) => {
  const { product_name, seller_name, seller_phone, price = 0, unit = 'pcs', category = 'Kuliner & Hasil Bumi', description = '', image_url = '/uploads/defaults/umkm-sample.svg', is_available = 1 } = req.body || {};
  if (!product_name || !seller_name || !seller_phone) return res.status(400).json({ error: 'Nama produk, penjual, dan nomor WA wajib diisi.' });
  const r = db.prepare('INSERT INTO lapak_products (product_name, seller_name, seller_phone, price, unit, category, description, image_url, is_available) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    product_name, seller_name, seller_phone, Number(price) || 0, unit, category, description, image_url, is_available ? 1 : 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM lapak_products WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/lapak/:id', (req, res) => {
  const { product_name, seller_name, seller_phone, price = 0, unit = 'pcs', category = 'Kuliner & Hasil Bumi', description = '', image_url = '', is_available = 1 } = req.body || {};
  db.prepare('UPDATE lapak_products SET product_name = ?, seller_name = ?, seller_phone = ?, price = ?, unit = ?, category = ?, description = ?, image_url = ?, is_available = ? WHERE id = ?').run(
    product_name, seller_name, seller_phone, Number(price) || 0, unit, category, description, image_url, is_available ? 1 : 0, req.params.id
  );
  res.json({ item: db.prepare('SELECT * FROM lapak_products WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/lapak/:id', (req, res) => {
  db.prepare('DELETE FROM lapak_products WHERE id = ?').run(req.params.id);
  res.json({ message: 'Produk lapak dihapus.' });
});

// Gallery
router.get('/admin/gallery/albums', (req, res) => {
  const albums = db.prepare('SELECT * FROM gallery_albums ORDER BY event_date DESC, id DESC').all();
  const photos = db.prepare('SELECT * FROM gallery_photos ORDER BY sort_order ASC, id ASC').all();
  const map = {};
  for (const p of photos) {
    if (!map[p.album_id]) map[p.album_id] = [];
    map[p.album_id].push(p);
  }
  res.json({ items: albums.map((a) => ({ ...a, photos: map[a.id] || [] })) });
});
router.post('/admin/gallery/albums', (req, res) => {
  const { title, description = '', cover_url = '/uploads/defaults/news-wisata.svg', event_date = '', is_published = 1 } = req.body || {};
  if (!title) return res.status(400).json({ error: 'Judul album wajib diisi.' });
  const r = db.prepare('INSERT INTO gallery_albums (title, description, cover_url, event_date, is_published) VALUES (?, ?, ?, ?, ?)').run(
    title, description, cover_url, event_date, is_published ? 1 : 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM gallery_albums WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/gallery/albums/:id', (req, res) => {
  const { title, description = '', cover_url = '', event_date = '', is_published = 1 } = req.body || {};
  db.prepare('UPDATE gallery_albums SET title = ?, description = ?, cover_url = ?, event_date = ?, is_published = ? WHERE id = ?').run(
    title, description, cover_url, event_date, is_published ? 1 : 0, req.params.id
  );
  res.json({ item: db.prepare('SELECT * FROM gallery_albums WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/gallery/albums/:id', (req, res) => {
  db.prepare('DELETE FROM gallery_albums WHERE id = ?').run(req.params.id);
  res.json({ message: 'Album galeri dihapus.' });
});
router.post('/admin/gallery/photos', (req, res) => {
  const { album_id, caption = '', image_url, sort_order = 0 } = req.body || {};
  if (!album_id || !image_url) return res.status(400).json({ error: 'Album dan URL foto wajib diisi.' });
  const r = db.prepare('INSERT INTO gallery_photos (album_id, caption, image_url, sort_order) VALUES (?, ?, ?, ?)').run(
    Number(album_id), caption, image_url, Number(sort_order) || 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM gallery_photos WHERE id = ?').get(r.lastInsertRowid) });
});
router.delete('/admin/gallery/photos/:id', (req, res) => {
  db.prepare('DELETE FROM gallery_photos WHERE id = ?').run(req.params.id);
  res.json({ message: 'Foto dihapus.' });
});

// Letter Types & Service Requests
router.get('/admin/letter-types', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM letter_types ORDER BY id ASC').all() });
});
router.post('/admin/letter-types', (req, res) => {
  const { code, name, description = '', requirements = [], template_body = '', is_active = 1 } = req.body || {};
  if (!code || !name) return res.status(400).json({ error: 'Kode dan nama jenis surat wajib diisi.' });
  const reqJson = Array.isArray(requirements) ? JSON.stringify(requirements) : String(requirements || '[]');
  const r = db.prepare('INSERT INTO letter_types (code, name, description, requirements, template_body, is_active) VALUES (?, ?, ?, ?, ?, ?)').run(
    code, name, description, reqJson, template_body, is_active ? 1 : 0
  );
  res.status(201).json({ item: db.prepare('SELECT * FROM letter_types WHERE id = ?').get(r.lastInsertRowid) });
});
router.put('/admin/letter-types/:id', (req, res) => {
  const { code, name, description = '', requirements = [], template_body = '', is_active = 1 } = req.body || {};
  const reqJson = Array.isArray(requirements) ? JSON.stringify(requirements) : String(requirements || '[]');
  db.prepare('UPDATE letter_types SET code = ?, name = ?, description = ?, requirements = ?, template_body = ?, is_active = ? WHERE id = ?').run(
    code, name, description, reqJson, template_body, is_active ? 1 : 0, req.params.id
  );
  res.json({ item: db.prepare('SELECT * FROM letter_types WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/letter-types/:id', (req, res) => {
  db.prepare('DELETE FROM letter_types WHERE id = ?').run(req.params.id);
  res.json({ message: 'Jenis surat dihapus.' });
});

router.get('/admin/service-requests', (req, res) => {
  const items = db.prepare(`
    SELECT sr.*, lt.name AS letter_name, lt.code AS letter_code, lt.template_body
    FROM service_requests sr
    JOIN letter_types lt ON lt.id = sr.letter_type_id
    ORDER BY sr.created_at DESC, sr.id DESC
  `).all();
  res.json({ items });
});
router.put('/admin/service-requests/:id', (req, res) => {
  const { status, letter_number = '', admin_notes = '' } = req.body || {};
  db.prepare("UPDATE service_requests SET status = ?, letter_number = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?").run(
    status, letter_number, admin_notes, req.params.id
  );
  const item = db.prepare(`
    SELECT sr.*, lt.name AS letter_name, lt.code AS letter_code, lt.template_body
    FROM service_requests sr JOIN letter_types lt ON lt.id = sr.letter_type_id WHERE sr.id = ?
  `).get(req.params.id);
  res.json({ item });
});
router.delete('/admin/service-requests/:id', (req, res) => {
  db.prepare('DELETE FROM service_requests WHERE id = ?').run(req.params.id);
  res.json({ message: 'Permohonan surat dihapus.' });
});

// Complaints
router.get('/admin/complaints', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM complaints ORDER BY created_at DESC, id DESC').all() });
});
router.put('/admin/complaints/:id', (req, res) => {
  const { status, admin_response = '' } = req.body || {};
  db.prepare("UPDATE complaints SET status = ?, admin_response = ?, updated_at = datetime('now') WHERE id = ?").run(
    status, admin_response, req.params.id
  );
  res.json({ item: db.prepare('SELECT * FROM complaints WHERE id = ?').get(req.params.id) });
});
router.delete('/admin/complaints/:id', (req, res) => {
  db.prepare('DELETE FROM complaints WHERE id = ?').run(req.params.id);
  res.json({ message: 'Pengaduan dihapus.' });
});

// Polls
router.get('/admin/polls', (req, res) => {
  const polls = db.prepare('SELECT * FROM polls ORDER BY id DESC').all();
  const options = db.prepare('SELECT * FROM poll_options ORDER BY id ASC').all();
  const byPoll = {};
  for (const o of options) {
    if (!byPoll[o.poll_id]) byPoll[o.poll_id] = [];
    byPoll[o.poll_id].push(o);
  }
  res.json({ items: polls.map((p) => ({ ...p, options: byPoll[p.id] || [] })) });
});
router.post('/admin/polls', (req, res) => {
  const { question, is_active = 1, options = [] } = req.body || {};
  if (!question || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ error: 'Pertanyaan polling dan minimal 2 opsi wajib diisi.' });
  }
  db.exec('BEGIN');
  try {
    if (is_active) {
      db.prepare('UPDATE polls SET is_active = 0').run();
    }
    const r = db.prepare('INSERT INTO polls (question, is_active) VALUES (?, ?)').run(question, is_active ? 1 : 0);
    const insOpt = db.prepare('INSERT INTO poll_options (poll_id, label, votes) VALUES (?, ?, 0)');
    for (const label of options) {
      if (String(label).trim()) insOpt.run(r.lastInsertRowid, String(label).trim());
    }
    db.exec('COMMIT');
    res.status(201).json({ id: r.lastInsertRowid });
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
});
router.put('/admin/polls/:id/activate', (req, res) => {
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE polls SET is_active = 0').run();
    db.prepare('UPDATE polls SET is_active = 1 WHERE id = ?').run(req.params.id);
    db.exec('COMMIT');
    res.json({ message: 'Polling diaktifkan.' });
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
});
router.delete('/admin/polls/:id', (req, res) => {
  db.prepare('DELETE FROM polls WHERE id = ?').run(req.params.id);
  res.json({ message: 'Polling dihapus.' });
});

// Guestbook
router.get('/admin/guestbook', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM guestbook ORDER BY visit_date DESC, id DESC').all() });
});
router.delete('/admin/guestbook/:id', (req, res) => {
  db.prepare('DELETE FROM guestbook WHERE id = ?').run(req.params.id);
  res.json({ message: 'Catatan buku tamu dihapus.' });
});

// Admin Users Management
router.get('/admin/users', (req, res) => {
  const users = db.prepare('SELECT id, username, full_name, email, role, created_at FROM users ORDER BY id ASC').all();
  res.json({ items: users });
});
router.post('/admin/users', (req, res) => {
  const { username, full_name, email = '', role = 'operator', password } = req.body || {};
  if (!username || !full_name || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Username, nama lengkap, dan password (min 6 karakter) wajib diisi.' });
  }
  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(String(username).trim());
  if (exists) return res.status(409).json({ error: 'Username sudah digunakan.' });

  const r = db.prepare('INSERT INTO users (username, full_name, email, role, password_hash) VALUES (?, ?, ?, ?, ?)').run(
    String(username).trim(),
    String(full_name).trim(),
    String(email).trim(),
    role,
    hashPassword(String(password))
  );
  res.status(201).json({
    item: db.prepare('SELECT id, username, full_name, email, role, created_at FROM users WHERE id = ?').get(r.lastInsertRowid),
  });
});
router.delete('/admin/users/:id', (req, res) => {
  if (Number(req.params.id) === Number(req.admin.id)) {
    return res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang login.' });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ message: 'Akun admin dihapus.' });
});

module.exports = router;
