const express = require('express');
const { db, getAllSettings } = require('../db');
const { getAutomaticPrayerTimes } = require('../prayerService');

const router = express.Router();

function computePopulationSummary() {
  const hamlets = db.prepare('SELECT * FROM hamlets ORDER BY sort_order ASC, id ASC').all();
  let totalMale = 0;
  let totalFemale = 0;
  let totalKk = 0;
  let totalRt = 0;
  for (const h of hamlets) {
    totalMale += Number(h.male_count || 0);
    totalFemale += Number(h.female_count || 0);
    totalKk += Number(h.kk_count || 0);
    totalRt += Number(h.rt_count || 0);
  }
  return {
    total_population: totalMale + totalFemale,
    total_male: totalMale,
    total_female: totalFemale,
    total_kk: totalKk,
    total_rt: totalRt,
    total_hamlets: hamlets.length,
  };
}

function getApbpSummary(year) {
  const years = db
    .prepare('SELECT DISTINCT fiscal_year FROM apbp_items ORDER BY fiscal_year DESC')
    .all()
    .map((r) => r.fiscal_year);
  const targetYear = year ? Number(year) : years[0] || new Date().getFullYear();
  const items = db
    .prepare('SELECT * FROM apbp_items WHERE fiscal_year = ? ORDER BY type ASC, sort_order ASC, id ASC')
    .all(targetYear);

  const summary = {
    pendapatan: { budget: 0, realized: 0 },
    belanja: { budget: 0, realized: 0 },
    pembiayaan: { budget: 0, realized: 0 },
  };
  for (const item of items) {
    if (summary[item.type]) {
      summary[item.type].budget += Number(item.budget_amount || 0);
      summary[item.type].realized += Number(item.realized_amount || 0);
    }
  }
  return { years, fiscal_year: targetYear, items, summary };
}

router.get('/bootstrap', async (req, res, next) => {
  try {
    const settings = getAllSettings();
    const announcements = db
      .prepare('SELECT * FROM announcements WHERE is_active = 1 ORDER BY sort_order ASC, id DESC')
      .all();
    const featuredArticles = db
      .prepare('SELECT * FROM articles WHERE is_published = 1 ORDER BY is_featured DESC, published_at DESC LIMIT 6')
      .all();
    const officials = db
      .prepare('SELECT * FROM officials WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')
      .all();
    const places = db
      .prepare('SELECT * FROM places WHERE is_published = 1 ORDER BY id ASC')
      .all();
    const recentAlbums = db
      .prepare('SELECT * FROM gallery_albums WHERE is_published = 1 ORDER BY event_date DESC, id DESC LIMIT 4')
      .all();
    const lapakPreview = db
      .prepare('SELECT * FROM lapak_products WHERE is_available = 1 ORDER BY id DESC LIMIT 4')
      .all();

    const activePoll = db.prepare('SELECT * FROM polls WHERE is_active = 1 ORDER BY id DESC LIMIT 1').get();
    let pollWithOptions = null;
    if (activePoll) {
      const options = db.prepare('SELECT * FROM poll_options WHERE poll_id = ? ORDER BY id ASC').all(activePoll.id);
      pollWithOptions = { ...activePoll, options };
    }

    const prayerTimes = await getAutomaticPrayerTimes();

    res.json({
      settings,
      announcements,
      featuredArticles,
      officials,
      places,
      recentAlbums,
      lapakPreview,
      statsSummary: computePopulationSummary(),
      apbp: getApbpSummary(),
      activePoll: pollWithOptions,
      prayerTimes,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/prayer-times', async (req, res, next) => {
  try {
    const force = req.query.refresh === '1';
    const prayerTimes = await getAutomaticPrayerTimes({ forceRefresh: force });
    res.json({ prayerTimes });
  } catch (err) {
    next(err);
  }
});

router.get('/articles', (req, res) => {
  const { category = '', q = '', page = '1', limit = '9' } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
  const offset = (pageNum - 1) * limitNum;

  const where = ['is_published = 1'];
  const params = [];

  if (category && category !== 'Semua') {
    where.push('category = ?');
    params.push(category);
  }
  if (q && q.trim()) {
    where.push('(title LIKE ? OR excerpt LIKE ? OR content LIKE ?)');
    const kw = `%${q.trim()}%`;
    params.push(kw, kw, kw);
  }

  const whereSql = where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) AS c FROM articles WHERE ${whereSql}`).get(...params).c;
  const items = db
    .prepare(`SELECT * FROM articles WHERE ${whereSql} ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?`)
    .all(...params, limitNum, offset);

  const categories = db
    .prepare('SELECT DISTINCT category FROM articles WHERE is_published = 1 ORDER BY category ASC')
    .all()
    .map((r) => r.category);

  res.json({
    items,
    categories,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

router.get('/articles/:slug', (req, res) => {
  const article = db.prepare('SELECT * FROM articles WHERE slug = ? AND is_published = 1').get(req.params.slug);
  if (!article) {
    return res.status(404).json({ error: 'Artikel tidak ditemukan.' });
  }
  db.prepare('UPDATE articles SET views = views + 1 WHERE id = ?').run(article.id);
  article.views += 1;

  const related = db
    .prepare('SELECT id, title, slug, category, image_url, published_at FROM articles WHERE is_published = 1 AND id != ? ORDER BY published_at DESC LIMIT 4')
    .all(article.id);

  res.json({ article, related });
});

router.get('/officials', (req, res) => {
  const items = db.prepare('SELECT * FROM officials WHERE is_active = 1 ORDER BY sort_order ASC, id ASC').all();
  res.json({ items });
});

router.get('/institutions', (req, res) => {
  const items = db.prepare('SELECT * FROM institutions WHERE is_active = 1 ORDER BY sort_order ASC, id ASC').all();
  res.json({ items });
});

router.get('/data', (req, res) => {
  const hamlets = db.prepare('SELECT * FROM hamlets ORDER BY sort_order ASC, id ASC').all();
  const statsRows = db.prepare('SELECT * FROM population_stats ORDER BY category ASC, sort_order ASC, id ASC').all();
  const groupedStats = {};
  for (const row of statsRows) {
    if (!groupedStats[row.category]) groupedStats[row.category] = [];
    groupedStats[row.category].push(row);
  }
  res.json({
    summary: computePopulationSummary(),
    hamlets,
    stats: groupedStats,
  });
});

router.get('/apbp', (req, res) => {
  res.json(getApbpSummary(req.query.year));
});

router.get('/regulations', (req, res) => {
  const { category = '', q = '' } = req.query;
  const where = ['is_published = 1'];
  const params = [];
  if (category) {
    where.push('category = ?');
    params.push(category);
  }
  if (q && q.trim()) {
    where.push('(title LIKE ? OR doc_number LIKE ? OR description LIKE ?)');
    const kw = `%${q.trim()}%`;
    params.push(kw, kw, kw);
  }
  const items = db
    .prepare(`SELECT * FROM regulations WHERE ${where.join(' AND ')} ORDER BY year DESC, id DESC`)
    .all(...params);
  res.json({ items });
});

router.get('/places', (req, res) => {
  const { category = '' } = req.query;
  const where = ['is_published = 1'];
  const params = [];
  if (category && category !== 'semua') {
    where.push('category = ?');
    params.push(category);
  }
  const items = db.prepare(`SELECT * FROM places WHERE ${where.join(' AND ')} ORDER BY id ASC`).all(...params);
  res.json({ items });
});

router.get('/lapak', (req, res) => {
  const { category = '', q = '' } = req.query;
  const where = ['is_available = 1'];
  const params = [];
  if (category && category !== 'Semua') {
    where.push('category = ?');
    params.push(category);
  }
  if (q && q.trim()) {
    where.push('(product_name LIKE ? OR seller_name LIKE ? OR description LIKE ?)');
    const kw = `%${q.trim()}%`;
    params.push(kw, kw, kw);
  }
  const items = db.prepare(`SELECT * FROM lapak_products WHERE ${where.join(' AND ')} ORDER BY id DESC`).all(...params);
  res.json({ items });
});

router.get('/gallery', (req, res) => {
  const albums = db
    .prepare('SELECT * FROM gallery_albums WHERE is_published = 1 ORDER BY event_date DESC, id DESC')
    .all();
  const photos = db.prepare('SELECT * FROM gallery_photos ORDER BY sort_order ASC, id ASC').all();
  const byAlbum = {};
  for (const p of photos) {
    if (!byAlbum[p.album_id]) byAlbum[p.album_id] = [];
    byAlbum[p.album_id].push(p);
  }
  res.json({
    albums: albums.map((a) => ({ ...a, photos: byAlbum[a.id] || [] })),
  });
});

router.get('/letter-types', (req, res) => {
  const items = db.prepare('SELECT * FROM letter_types WHERE is_active = 1 ORDER BY id ASC').all();
  res.json({
    items: items.map((i) => ({
      ...i,
      requirements: (() => {
        try {
          return JSON.parse(i.requirements || '[]');
        } catch {
          return [];
        }
      })(),
    })),
  });
});

router.post('/service-requests', (req, res) => {
  const { letter_type_id, applicant_name, nik, kk_number, phone, address, purpose, extra_data } = req.body || {};
  if (!letter_type_id || !applicant_name || !nik || !phone || !address || !purpose) {
    return res.status(400).json({ error: 'Mohon lengkapi semua kolom wajib (Jenis Surat, Nama, NIK, No. HP, Alamat, dan Keperluan).' });
  }
  if (!/^\d{16}$/.test(String(nik).trim())) {
    return res.status(400).json({ error: 'NIK harus terdiri dari 16 digit angka.' });
  }
  const letterType = db.prepare('SELECT id, name FROM letter_types WHERE id = ? AND is_active = 1').get(letter_type_id);
  if (!letterType) {
    return res.status(404).json({ error: 'Jenis surat tidak ditemukan.' });
  }

  const rand = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  const ticketCode = `SRT-${year}-${rand}`;

  const result = db.prepare(`
    INSERT INTO service_requests (ticket_code, letter_type_id, applicant_name, nik, kk_number, phone, address, purpose, extra_data)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    ticketCode,
    letter_type_id,
    String(applicant_name).trim(),
    String(nik).trim(),
    kk_number ? String(kk_number).trim() : null,
    String(phone).trim(),
    String(address).trim(),
    String(purpose).trim(),
    JSON.stringify(extra_data || {})
  );

  res.status(201).json({
    id: result.lastInsertRowid,
    ticket_code: ticketCode,
    letter_name: letterType.name,
    status: 'menunggu',
    message: 'Permohonan surat berhasil dikirim. Simpan kode tiket Anda untuk melacak status pengajuan.',
  });
});

router.get('/service-requests/track', (req, res) => {
  const { query = '' } = req.query;
  const q = String(query).trim();
  if (!q) {
    return res.status(400).json({ error: 'Masukkan Kode Tiket atau NIK 16 digit.' });
  }
  const rows = db.prepare(`
    SELECT sr.id, sr.ticket_code, sr.applicant_name, sr.address, sr.purpose, sr.status, sr.letter_number, sr.admin_notes, sr.created_at, sr.updated_at,
           lt.name AS letter_name, lt.code AS letter_code
    FROM service_requests sr
    JOIN letter_types lt ON lt.id = sr.letter_type_id
    WHERE sr.ticket_code = ? OR sr.nik = ?
    ORDER BY sr.created_at DESC
  `).all(q, q);

  res.json({ items: rows });
});

router.post('/complaints', (req, res) => {
  const { reporter_name, phone, category, subject, message, location } = req.body || {};
  if (!reporter_name || !subject || !message) {
    return res.status(400).json({ error: 'Nama pelapor, judul laporan, dan isi pengaduan wajib diisi.' });
  }
  const rand = Math.floor(100 + Math.random() * 900);
  const year = new Date().getFullYear();
  const ticketCode = `ADU-${year}-${rand}`;

  const result = db.prepare(`
    INSERT INTO complaints (ticket_code, reporter_name, phone, category, subject, message, location)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    ticketCode,
    String(reporter_name).trim(),
    phone ? String(phone).trim() : null,
    category || 'Pelayanan Publik',
    String(subject).trim(),
    String(message).trim(),
    location ? String(location).trim() : null
  );

  res.status(201).json({
    id: result.lastInsertRowid,
    ticket_code: ticketCode,
    status: 'baru',
    message: 'Pengaduan / aspirasi Anda telah diterima dan akan segera ditindaklanjuti.',
  });
});

router.get('/complaints', (req, res) => {
  const { ticket = '' } = req.query;
  if (ticket && ticket.trim()) {
    const item = db
      .prepare('SELECT id, ticket_code, reporter_name, category, subject, message, location, status, admin_response, created_at, updated_at FROM complaints WHERE ticket_code = ?')
      .get(ticket.trim());
    return res.json({ items: item ? [item] : [] });
  }
  const items = db
    .prepare('SELECT id, ticket_code, reporter_name, category, subject, message, location, status, admin_response, created_at, updated_at FROM complaints ORDER BY created_at DESC LIMIT 10')
    .all();
  res.json({ items });
});

router.post('/polls/:pollId/vote', (req, res) => {
  const { optionId } = req.body || {};
  const poll = db.prepare('SELECT id FROM polls WHERE id = ? AND is_active = 1').get(req.params.pollId);
  if (!poll) {
    return res.status(404).json({ error: 'Polling tidak ditemukan atau sudah ditutup.' });
  }
  const opt = db.prepare('SELECT id FROM poll_options WHERE id = ? AND poll_id = ?').get(optionId, poll.id);
  if (!opt) {
    return res.status(400).json({ error: 'Pilihan polling tidak valid.' });
  }
  db.prepare('UPDATE poll_options SET votes = votes + 1 WHERE id = ?').run(opt.id);
  const options = db.prepare('SELECT * FROM poll_options WHERE poll_id = ? ORDER BY id ASC').all(poll.id);
  res.json({ poll_id: poll.id, options });
});

router.post('/guestbook', (req, res) => {
  const { name, institution, phone, purpose, meet_with } = req.body || {};
  if (!name || !purpose) {
    return res.status(400).json({ error: 'Nama dan keperluan kunjungan wajib diisi.' });
  }
  db.prepare('INSERT INTO guestbook (name, institution, phone, purpose, meet_with) VALUES (?, ?, ?, ?, ?)').run(
    String(name).trim(),
    institution || null,
    phone || null,
    String(purpose).trim(),
    meet_with || null
  );
  res.status(201).json({ message: 'Terima kasih, data buku tamu berhasil dicatat.' });
});

module.exports = router;
