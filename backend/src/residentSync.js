const { db } = require('./db');

function computeAge(birthDateStr) {
  if (!birthDateStr) return 25;
  const d = new Date(birthDateStr);
  if (Number.isNaN(d.getTime())) return 25;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

function getAgeGroup(birthDateStr) {
  const age = computeAge(birthDateStr);
  if (age <= 5) return '0 - 5 Tahun (Balita)';
  if (age <= 17) return '6 - 17 Tahun (Usia Sekolah)';
  if (age <= 35) return '18 - 35 Tahun (Pemuda)';
  if (age <= 59) return '36 - 59 Tahun (Produktif)';
  return '60+ Tahun (Lansia)';
}

const CATEGORY_ORDER = {
  jenis_kelamin: ['Laki-Laki', 'Perempuan'],
  agama: ['Islam', 'Kristen Protestan', 'Katolik', 'Hindu / Buddha', 'Konghucu'],
  pendidikan: [
    'Belum / Tidak Sekolah',
    'Tamat SD / Sederajat',
    'SLTP / Sederajat',
    'SLTA / Sederajat',
    'Diploma / Sarjana (D1-S2)',
  ],
  pekerjaan: [
    'Petani / Pekebun',
    'Nelayan / Perikanan',
    'Wiraswasta / Pedagang',
    'Pelajar / Mahasiswa',
    'Mengurus Rumah Tangga',
    'ASN / TNI / Polri / Perangkat',
    'Belum / Tidak Bekerja',
  ],
  umur: [
    '0 - 5 Tahun (Balita)',
    '6 - 17 Tahun (Usia Sekolah)',
    '18 - 35 Tahun (Pemuda)',
    '36 - 59 Tahun (Produktif)',
    '60+ Tahun (Lansia)',
  ],
  warga_negara: ['Warga Negara Indonesia (WNI)', 'Warga Negara Asing (WNA)'],
};

function syncPekonDataFromResidents() {
  const residents = db.prepare("SELECT * FROM residents WHERE status = 'aktif'").all();
  const hamlets = db.prepare('SELECT * FROM hamlets ORDER BY sort_order ASC, id ASC').all();

  db.exec('BEGIN');
  try {
    // 1. Update each hamlet (Pemangku) totals from active residents
    const updateHamlet = db.prepare(
      'UPDATE hamlets SET male_count = ?, female_count = ?, kk_count = ?, rt_count = ? WHERE id = ?'
    );
    for (const h of hamlets) {
      const inHamlet = residents.filter((r) => Number(r.hamlet_id) === Number(h.id));
      let male = 0;
      let female = 0;
      const kkSet = new Set();
      const rtSet = new Set();

      for (const r of inHamlet) {
        if (r.gender === 'Perempuan') female++;
        else male++;
        if (r.kk_number && String(r.kk_number).trim()) kkSet.add(String(r.kk_number).trim());
        if (r.rt && String(r.rt).trim()) rtSet.add(String(r.rt).trim());
      }

      const rtCount = rtSet.size > 0 ? rtSet.size : h.rt_count;
      updateHamlet.run(male, female, kkSet.size, rtCount, h.id);
    }

    // 2. Rebuild all 6 population_stats categories
    const delCat = db.prepare('DELETE FROM population_stats WHERE category = ?');
    const insStat = db.prepare(
      'INSERT INTO population_stats (category, label, male_count, female_count, total_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
    );

    const extractors = {
      jenis_kelamin: (r) => (r.gender === 'Perempuan' ? 'Perempuan' : 'Laki-Laki'),
      agama: (r) => {
        const rel = String(r.religion || 'Islam').trim();
        if (rel === 'Hindu' || rel === 'Buddha') return 'Hindu / Buddha';
        return rel || 'Islam';
      },
      pendidikan: (r) => String(r.education || 'SLTA / Sederajat').trim(),
      pekerjaan: (r) => String(r.occupation || 'Belum / Tidak Bekerja').trim(),
      umur: (r) => getAgeGroup(r.birth_date),
      warga_negara: (r) => String(r.citizenship || 'Warga Negara Indonesia (WNI)').trim(),
    };

    for (const [category, extractor] of Object.entries(extractors)) {
      const buckets = new Map();
      for (const label of CATEGORY_ORDER[category] || []) {
        buckets.set(label, { male: 0, female: 0 });
      }

      for (const r of residents) {
        const label = extractor(r);
        if (!buckets.has(label)) {
          buckets.set(label, { male: 0, female: 0 });
        }
        const entry = buckets.get(label);
        if (r.gender === 'Perempuan') entry.female++;
        else entry.male++;
      }

      delCat.run(category);
      let order = 1;
      for (const [label, counts] of buckets.entries()) {
        const total = counts.male + counts.female;
        insStat.run(category, label, counts.male, counts.female, total, order++);
      }
    }

    db.exec('COMMIT');

    return {
      total_active_residents: residents.length,
      hamlets: db.prepare('SELECT * FROM hamlets ORDER BY sort_order ASC, id ASC').all(),
    };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = {
  computeAge,
  getAgeGroup,
  syncPekonDataFromResidents,
};
