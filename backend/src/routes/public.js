const express = require('express');
const db = require('../db');
const { getAutomaticPrayerTimes } = require('../prayerService');

const router = express.Router();
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function computePopulationSummary() {
  const hamlets = await db.all('SELECT * FROM hamlets ORDER BY sort_order ASC, id ASC');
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

async function getApbpSummary(year) {
  const yearsRows = await db.all('SELECT DISTINCT fiscal_year FROM apbp_items ORDER BY fiscal_year DESC');
  const years = yearsRows.map((r) => Number(r.fiscal_year));
  const targetYear = year ? Number(year) : years[0] || new Date().getFullYear();
  const items = await db.all(
    'SELECT * FROM apbp_items WHERE fiscal_year = ? ORDER BY type ASC, sort_order ASC, id ASC',
    [targetYear]
  );

  const summary = {
    pendapatan: { budget: 0, realized: 0 },
    belanja: { budget: 0, realized: 0 },
    pembiayaan: { budget: 0, realized: 0 },
  };
  for (const item of items) {
    item.budget_amount = Number(item.budget_amount || 0);
    item.realized_amount = Number(item.realized_amount || 0);
    if (summary[item.type]) {
      summary[item.type].budget += item.budget_amount;
      summary[item.type].realized += item.realized_amount;
    }
  }
  return { years, fiscal_year: targetYear, items, summary };
}

router.get('/bootstrap', ah(async (req, res) => {
  const [
    settings,
    announcements,
    featuredArticles,
    officials,
    places,
    recentAlbums,
    lapakPreview,
    activePoll,
    statsSummary,
    apbp,
    prayerTimes,
  ] = await Promise.all([
    db.getAllSettings(),
    db.all('SELECT * FROM announcements WHERE is_active = 1 ORDER BY sort_order ASC, id DESC'),
    db.all('SELECT * FROM articles WHERE is_published = 1 ORDER BY is_featured DESC, published_at DESC LIMIT 6'),
    db.all('SELECT * FROM officials WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'),
    db.all('SELECT * FROM places WHERE is_published = 1 ORDER BY id ASC'),
    db.all('SELECT * FROM gallery_albums WHERE is_published = 1 ORDER BY event_date DESC, id DESC LIMIT 4'),
    db.all('SELECT * FROM lapak_products WHERE is_available = 1 ORDER BY id DESC LIMIT 4'),
    db.get('SELECT * FROM polls WHERE is_active = 1 ORDER BY id DESC LIMIT 1'),
    computePopulationSummary(),
    getApbpSummary(),
    getAutomaticPrayerTimes(),
  ]);

  let pollWithOptions = null;
  if (activePoll) {
    const options = await db.all('SELECT * FROM poll_options WHERE poll_id = ? ORDER BY id ASC', [activePoll.id]);
    pollWithOptions = { ...activePoll, options };
  }

  res.json({
    settings,
    announcements,
    featuredArticles,
    officials,
    places,
    recentAlbums,
    lapakPreview: lapakPreview.map((l) => ({ ...l, price: Number(l.price || 0) })),
    statsSummary,
    apbp,
    activePoll: pollWithOptions,
    prayerTimes,
  });
}));

router.get('/prayer-times', ah(async (req, res) => {
  const force = req.query.refresh === '1';
  const prayerTimes = await getAutomaticPrayerTimes({ forceRefresh: force });
  res.json({ prayerTimes });
}));

router.get('/articles', ah(async (req, res) => {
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
    where.push('(LOWER(title) LIKE LOWER(?) OR LOWER(excerpt) LIKE LOWER(?) OR LOWER(content) LIKE LOWER(?))');
    const kw = `%${q.trim()}%`;
    params.push(kw, kw, kw);
  }

  const whereSql = where.join(' AND ');
  const countRow = await db.get(`SELECT COUNT(*) AS c FROM articles WHERE ${whereSql}`, params);
  const total = Number(countRow?.c || 0);
  const items = await db.all(
    `SELECT * FROM articles WHERE ${whereSql} ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  const catRows = await db.all('SELECT DISTINCT category FROM articles WHERE is_published = 1 ORDER BY category ASC');
  const categories = catRows.map((r) => r.category);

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
}));

router.get('/articles/:slug', ah(async (req, res) => {
  const article = await db.get('SELECT * FROM articles WHERE slug = ? AND is_published = 1', [req.params.slug]);
  if (!article) {
    return res.status(404).json({ error: 'Artikel tidak ditemukan.' });
  }
  await db.run('UPDATE articles SET views = views + 1 WHERE id = ?', [article.id]);
  article.views = Number(article.views || 0) + 1;

  const related = await db.all(
    'SELECT id, title, slug, category, image_url, published_at FROM articles WHERE is_published = 1 AND id != ? ORDER BY published_at DESC LIMIT 4',
    [article.id]
  );

  res.json({ article, related });
}));

router.get('/officials', ah(async (req, res) => {
  const items = await db.all('SELECT * FROM officials WHERE is_active = 1 ORDER BY sort_order ASC, id ASC');
  res.json({ items });
}));

router.get('/institutions', ah(async (req, res) => {
  const items = await db.all('SELECT * FROM institutions WHERE is_active = 1 ORDER BY sort_order ASC, id ASC');
  res.json({ items });
}));

router.get('/data', ah(async (req, res) => {
  const [summary, hamlets, statsRows] = await Promise.all([
    computePopulationSummary(),
    db.all('SELECT * FROM hamlets ORDER BY sort_order ASC, id ASC'),
    db.all('SELECT * FROM population_stats ORDER BY category ASC, sort_order ASC, id ASC'),
  ]);
  const groupedStats = {};
  for (const row of statsRows) {
    if (!groupedStats[row.category]) groupedStats[row.category] = [];
    groupedStats[row.category].push(row);
  }
  res.json({ summary, hamlets, stats: groupedStats });
}));

router.get('/apbp', ah(async (req, res) => {
  res.json(await getApbpSummary(req.query.year));
}));

router.get('/regulations', ah(async (req, res) => {
  const { category = '', q = '' } = req.query;
  const where = ['is_published = 1'];
  const params = [];
  if (category) {
    where.push('category = ?');
    params.push(category);
  }
  if (q && q.trim()) {
    where.push('(LOWER(title) LIKE LOWER(?) OR LOWER(doc_number) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?))');
    const kw = `%${q.trim()}%`;
    params.push(kw, kw, kw);
  }
  const items = await db.all(
    `SELECT * FROM regulations WHERE ${where.join(' AND ')} ORDER BY year DESC, id DESC`,
    params
  );
  res.json({ items });
}));

router.get('/places', ah(async (req, res) => {
  const { category = '' } = req.query;
  const where = ['is_published = 1'];
  const params = [];
  if (category && category !== 'semua') {
    where.push('category = ?');
    params.push(category);
  }
  const items = await db.all(`SELECT * FROM places WHERE ${where.join(' AND ')} ORDER BY id ASC`, params);
  res.json({ items });
}));

router.get('/lapak', ah(async (req, res) => {
  const { category = '', q = '' } = req.query;
  const where = ['is_available = 1'];
  const params = [];
  if (category && category !== 'Semua') {
    where.push('category = ?');
    params.push(category);
  }
  if (q && q.trim()) {
    where.push('(LOWER(product_name) LIKE LOWER(?) OR LOWER(seller_name) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?))');
    const kw = `%${q.trim()}%`;
    params.push(kw, kw, kw);
  }
  const items = await db.all(`SELECT * FROM lapak_products WHERE ${where.join(' AND ')} ORDER BY id DESC`, params);
  res.json({ items: items.map((l) => ({ ...l, price: Number(l.price || 0) })) });
}));

router.get('/gallery', ah(async (req, res) => {
  const [albums, photos] = await Promise.all([
    db.all('SELECT * FROM gallery_albums WHERE is_published = 1 ORDER BY event_date DESC, id DESC'),
    db.all('SELECT * FROM gallery_photos ORDER BY sort_order ASC, id ASC'),
  ]);
  const byAlbum = {};
  for (const p of photos) {
    if (!byAlbum[p.album_id]) byAlbum[p.album_id] = [];
    byAlbum[p.album_id].push(p);
  }
  res.json({
    albums: albums.map((a) => ({ ...a, photos: byAlbum[a.id] || [] })),
  });
}));

router.get('/letter-types', ah(async (req, res) => {
  const items = await db.all('SELECT * FROM letter_types WHERE is_active = 1 ORDER BY id ASC');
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
}));

router.post('/service-requests', ah(async (req, res) => {
  const { letter_type_id, applicant_name, nik, kk_number, phone, address, purpose, extra_data } = req.body || {};
  if (!letter_type_id || !applicant_name || !nik || !phone || !address || !purpose) {
    return res.status(400).json({ error: 'Mohon lengkapi semua kolom wajib (Jenis Surat, Nama, NIK, No. HP, Alamat, dan Keperluan).' });
  }
  if (!/^\d{16}$/.test(String(nik).trim())) {
    return res.status(400).json({ error: 'NIK harus terdiri dari 16 digit angka.' });
  }
  const letterType = await db.get('SELECT id, name FROM letter_types WHERE id = ? AND is_active = 1', [Number(letter_type_id)]);
  if (!letterType) {
    return res.status(404).json({ error: 'Jenis surat tidak ditemukan.' });
  }

  const rand = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  const ticketCode = `SRT-${year}-${rand}`;

  const result = await db.insert(
    `INSERT INTO service_requests (ticket_code, letter_type_id, applicant_name, nik, kk_number, phone, address, purpose, extra_data)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ticketCode,
      Number(letter_type_id),
      String(applicant_name).trim(),
      String(nik).trim(),
      kk_number ? String(kk_number).trim() : null,
      String(phone).trim(),
      String(address).trim(),
      String(purpose).trim(),
      JSON.stringify(extra_data || {}),
    ]
  );

  res.status(201).json({
    id: result.lastInsertRowid,
    ticket_code: ticketCode,
    letter_name: letterType.name,
    status: 'menunggu',
    message: 'Permohonan surat berhasil dikirim. Simpan kode tiket Anda untuk melacak status pengajuan.',
  });
}));

router.get('/service-requests/track', ah(async (req, res) => {
  const { query = '' } = req.query;
  const q = String(query).trim();
  if (!q) {
    return res.status(400).json({ error: 'Masukkan Kode Tiket atau NIK 16 digit.' });
  }
  const rows = await db.all(
    `SELECT sr.id, sr.ticket_code, sr.applicant_name, sr.address, sr.purpose, sr.status, sr.letter_number, sr.admin_notes, sr.created_at, sr.updated_at,
            lt.name AS letter_name, lt.code AS letter_code
     FROM service_requests sr
     JOIN letter_types lt ON lt.id = sr.letter_type_id
     WHERE sr.ticket_code = ? OR sr.nik = ?
     ORDER BY sr.created_at DESC`,
    [q, q]
  );

  res.json({ items: rows });
}));

router.post('/complaints', ah(async (req, res) => {
  const { reporter_name, phone, category, subject, message, location } = req.body || {};
  if (!reporter_name || !subject || !message) {
    return res.status(400).json({ error: 'Nama pelapor, judul laporan, dan isi pengaduan wajib diisi.' });
  }
  const rand = Math.floor(100 + Math.random() * 900);
  const year = new Date().getFullYear();
  const ticketCode = `ADU-${year}-${rand}`;

  const result = await db.insert(
    `INSERT INTO complaints (ticket_code, reporter_name, phone, category, subject, message, location)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      ticketCode,
      String(reporter_name).trim(),
      phone ? String(phone).trim() : null,
      category || 'Pelayanan Publik',
      String(subject).trim(),
      String(message).trim(),
      location ? String(location).trim() : null,
    ]
  );

  res.status(201).json({
    id: result.lastInsertRowid,
    ticket_code: ticketCode,
    status: 'baru',
    message: 'Pengaduan / aspirasi Anda telah diterima dan akan segera ditindaklanjuti.',
  });
}));

router.get('/complaints', ah(async (req, res) => {
  const { ticket = '' } = req.query;
  if (ticket && ticket.trim()) {
    const item = await db.get(
      'SELECT id, ticket_code, reporter_name, category, subject, message, location, status, admin_response, created_at, updated_at FROM complaints WHERE ticket_code = ?',
      [ticket.trim()]
    );
    return res.json({ items: item ? [item] : [] });
  }
  const items = await db.all(
    'SELECT id, ticket_code, reporter_name, category, subject, message, location, status, admin_response, created_at, updated_at FROM complaints ORDER BY created_at DESC LIMIT 10'
  );
  res.json({ items });
}));

router.post('/polls/:pollId/vote', ah(async (req, res) => {
  const { optionId } = req.body || {};
  const poll = await db.get('SELECT id FROM polls WHERE id = ? AND is_active = 1', [Number(req.params.pollId)]);
  if (!poll) {
    return res.status(404).json({ error: 'Polling tidak ditemukan atau sudah ditutup.' });
  }
  const opt = await db.get('SELECT id FROM poll_options WHERE id = ? AND poll_id = ?', [Number(optionId), poll.id]);
  if (!opt) {
    return res.status(400).json({ error: 'Pilihan polling tidak valid.' });
  }
  await db.run('UPDATE poll_options SET votes = votes + 1 WHERE id = ?', [opt.id]);
  const options = await db.all('SELECT * FROM poll_options WHERE poll_id = ? ORDER BY id ASC', [poll.id]);
  res.json({ poll_id: poll.id, options });
}));

router.post('/guestbook', ah(async (req, res) => {
  const { name, institution, phone, purpose, meet_with } = req.body || {};
  if (!name || !purpose) {
    return res.status(400).json({ error: 'Nama dan keperluan kunjungan wajib diisi.' });
  }
  await db.run('INSERT INTO guestbook (name, institution, phone, purpose, meet_with) VALUES (?, ?, ?, ?, ?)', [
    String(name).trim(),
    institution || null,
    phone || null,
    String(purpose).trim(),
    meet_with || null,
  ]);
  res.status(201).json({ message: 'Terima kasih, data buku tamu berhasil dicatat.' });
}));

module.exports = router;
