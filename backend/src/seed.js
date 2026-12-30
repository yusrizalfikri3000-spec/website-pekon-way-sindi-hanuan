const db = require('./db');
const { hashPassword } = require('./auth');
const { ensureDefaultAssets } = require('./defaultAssets');

let readyPromise = null;

async function ensureMissingDefaults() {
  const defaults = {
    prayer_config: {
      val: {
        mode: 'auto',
        city_id: '1008',
        city_name: 'KAB. PESISIR BARAT, LAMPUNG',
      },
      cat: 'modules',
    },
    data_pekon_title: { val: 'Data Kependudukan & Wilayah', cat: 'data_pekon' },
    data_pekon_subtitle: {
      val: 'Statistik demografi, wilayah pemangku, pendidikan, pekerjaan, agama, dan kelompok umur',
      cat: 'data_pekon',
    },
  };
  for (const [k, item] of Object.entries(defaults)) {
    const exists = await db.get('SELECT key FROM settings WHERE key = ?', [k]);
    if (!exists) {
      await db.upsertSetting(k, item.val, item.cat);
    }
  }
}

async function seedDatabase(force = false) {
  await db.initSchema();
  if (!process.env.VERCEL) {
    try {
      ensureDefaultAssets();
    } catch {
      // Ignore on read-only filesystems
    }
  }
  await ensureMissingDefaults();

  const existingAdmin = await db.get('SELECT id FROM users LIMIT 1');
  if (existingAdmin && !force) {
    return;
  }

  await db.transaction(async (tx) => {
    if (!existingAdmin) {
      await tx.run(
        'INSERT INTO users (username, full_name, email, role, password_hash) VALUES (?, ?, ?, ?, ?)',
        [
          'admin',
          'Administrator Pekon Way Sindi Hanuan',
          'admin@waysindihanuan.desa.id',
          'superadmin',
          hashPassword('admin123'),
        ]
      );
    }

    const defaultSettings = {
      pekon_name: { val: 'Pekon Way Sindi Hanuan', cat: 'identity' },
      tagline: { val: 'Sistem Informasi & Pelayanan Digital Pemerintah Pekon Way Sindi Hanuan', cat: 'identity' },
      head_title: { val: 'Peratin', cat: 'identity' },
      hamlet_title: { val: 'Pemangku', cat: 'identity' },
      kecamatan: { val: 'Karya Penggawa', cat: 'identity' },
      kabupaten: { val: 'Pesisir Barat', cat: 'identity' },
      provinsi: { val: 'Lampung', cat: 'identity' },
      kode_pos: { val: '34878', cat: 'identity' },
      kode_pekon: { val: '18.13.02.2007', cat: 'identity' },
      alamat_kantor: { val: 'Jl. Lintas Barat Pekon Way Sindi Hanuan, Kec. Karya Penggawa, Kab. Pesisir Barat, Lampung 34878', cat: 'identity' },
      email: { val: 'pemerintah@waysindihanuan.desa.id', cat: 'identity' },
      phone: { val: '(0728) 5100-234', cat: 'identity' },
      whatsapp: { val: '6281272003487', cat: 'identity' },
      working_hours: {
        val: [
          { day: 'Senin - Kamis', hours: '08:00 - 15:30 WIB', open: true },
          { day: 'Jumat', hours: '08:00 - 11:30 WIB', open: true },
          { day: 'Sabtu - Minggu', hours: 'Tutup (Layanan Darurat via WA)', open: false },
        ],
        cat: 'identity',
      },
      map_lat: { val: -5.0683, cat: 'map' },
      map_lng: { val: 103.925, cat: 'map' },
      map_zoom: { val: 14, cat: 'map' },
      google_maps_url: { val: 'https://www.google.com/maps/search/?api=1&query=-5.0683,103.9250', cat: 'map' },

      logo_url: { val: '/uploads/defaults/logo-pekon.svg', cat: 'appearance' },
      favicon_url: { val: '/uploads/defaults/logo-pekon.svg', cat: 'appearance' },
      hero_banner_url: { val: '/uploads/defaults/banner-pekon.svg', cat: 'appearance' },
      primary_color: { val: '#0f766e', cat: 'appearance' },
      secondary_color: { val: '#0284c7', cat: 'appearance' },
      accent_color: { val: '#d97706', cat: 'appearance' },
      footer_text: {
        val: 'Portal Resmi Pemerintah Pekon Way Sindi Hanuan, Kecamatan Karya Penggawa, Kabupaten Pesisir Barat, Provinsi Lampung. Wujud keterbukaan informasi publik dan percepatan layanan masyarakat.',
        cat: 'appearance',
      },
      copyright_text: { val: 'Hak Cipta © 2026 Pemerintah Pekon Way Sindi Hanuan. Seluruh Hak Dilindungi.', cat: 'appearance' },

      social_facebook: { val: 'https://facebook.com', cat: 'social' },
      social_instagram: { val: 'https://instagram.com', cat: 'social' },
      social_youtube: { val: 'https://youtube.com', cat: 'social' },
      social_tiktok: { val: 'https://tiktok.com', cat: 'social' },

      sambutan_nama: { val: 'Hendra Wijaya, S.Sos', cat: 'sambutan' },
      sambutan_jabatan: { val: 'Peratin Pekon Way Sindi Hanuan', cat: 'sambutan' },
      sambutan_foto: { val: '/uploads/defaults/avatar-peratin.svg', cat: 'sambutan' },
      sambutan_judul: { val: 'Sambutan Peratin Pekon Way Sindi Hanuan', cat: 'sambutan' },
      sambutan_isi: {
        val: 'Assalamu’alaikum Warahmatullahi Wabarakatuh.\n\nTabik Pun! Puji syukur kita panjatkan ke hadirat Allah SWT atas segala limpahan rahmat-Nya. Hadirnya Website Resmi Pemerintah Pekon Way Sindi Hanuan merupakan wujud nyata komitmen kami dalam menghadirkan tata kelola pemerintahan pekon yang transparan, akuntabel, dan dekat dengan masyarakat.\n\nMelalui portal digital ini, warga dapat mengakses informasi pembangunan, transparansi Anggaran Pendapatan dan Belanja Pekon (APBP), potensi wisata alam dan UMKM lokal, serta mengajukan layanan administrasi surat secara mandiri dari mana saja. Mari bersama-sama membangun Pekon Way Sindi Hanuan yang maju, mandiri, dan sejahtera.',
        cat: 'sambutan',
      },

      profil_sejarah: {
        val: 'Pekon Way Sindi Hanuan merupakan salah satu pekon di Kecamatan Karya Penggawa, Kabupaten Pesisir Barat, Provinsi Lampung. Nama "Way Sindi Hanuan" berasal dari kearifan lokal masyarakat pesisir dan aliran Sungai Way Hanuan yang menjadi sumber kehidupan warga sejak dahulu kala.\n\nMasyarakat Pekon Way Sindi Hanuan hidup rukun dengan mata pencaharian utama di bidang pertanian, perkebunan (kelapa, cengkeh, damar mata kucing, kopi), perikanan, serta sektor pariwisata alam yang terus berkembang.',
        cat: 'profile',
      },
      profil_visi: {
        val: 'Terwujudnya Pekon Way Sindi Hanuan yang Maju, Mandiri, Transparan, Religius, dan Sejahtera Berbasis Potensi Pertanian dan Ekowisata Lokal.',
        cat: 'profile',
      },
      profil_misi: {
        val: [
          'Meningkatkan kualitas tata kelola pemerintahan pekon yang bersih, transparan, dan berbasis layanan digital.',
          'Memperkuat pembangunan infrastruktur dasar antar pemangku dan akses jalan usaha tani.',
          'Mendorong kemandirian ekonomi warga melalui penguatan BUMDes/BUMPekon, koperasi, dan pemasaran produk UMKM lokal.',
          'Mengembangkan potensi ekowisata alam seperti Air Terjun Way Detum, Goa Matu, dan kawasan aliran Way Hanuan.',
          'Meningkatkan kualitas pendidikan, kesehatan masyarakat, dan pelestarian adat budaya Sai Batin.',
        ],
        cat: 'profile',
      },
      luas_wilayah: { val: '1.245 Ha', cat: 'profile' },
      batas_utara: { val: 'Pekon Way Sindi Utara / Hutan Kawasan', cat: 'profile' },
      batas_selatan: { val: 'Pekon Way Nukak & Samudra Hindia', cat: 'profile' },
      batas_timur: { val: 'Kawasan Perbukitan Bukit Barisan Selatan', cat: 'profile' },
      batas_barat: { val: 'Pekon Way Sindi & Pesisir Pantai Barat', cat: 'profile' },

      idm_tahun: { val: 2025, cat: 'idm' },
      idm_skor: { val: 0.7428, cat: 'idm' },
      idm_status: { val: 'Maju', cat: 'idm' },
      idm_target_status: { val: 'Mandiri', cat: 'idm' },
      idm_iks: { val: 0.794, cat: 'idm' },
      idm_ike: { val: 0.701, cat: 'idm' },
      idm_ikl: { val: 0.733, cat: 'idm' },
      sdgs_skor: { val: 68.45, cat: 'idm' },
      sdgs_details: {
        val: [
          { no: 1, name: 'Pekon Tanpa Kemiskinan', score: 74.2 },
          { no: 2, name: 'Pekon Tanpa Kelaparan', score: 78.5 },
          { no: 3, name: 'Pekon Sehat dan Sejahtera', score: 72.0 },
          { no: 4, name: 'Pendidikan Pekon Berkualitas', score: 69.8 },
          { no: 5, name: 'Keterlibatan Perempuan Pekon', score: 66.4 },
          { no: 6, name: 'Pekon Layak Air Bersih & Sanitasi', score: 75.1 },
          { no: 7, name: 'Pekon Berenergi Bersih & Terbarukan', score: 82.0 },
          { no: 8, name: 'Pertumbuhan Ekonomi Pekon Merata', score: 64.3 },
          { no: 9, name: 'Infrastruktur & Inovasi Pekon', score: 67.9 },
          { no: 10, name: 'Pekon Tanpa Kesenjangan', score: 71.0 },
          { no: 11, name: 'Kawasan Pemukiman Aman & Nyaman', score: 73.5 },
          { no: 12, name: 'Konsumsi & Produksi Sadar Lingkungan', score: 62.4 },
          { no: 13, name: 'Pekon Tanggap Perubahan Iklim', score: 60.0 },
          { no: 14, name: 'Pekon Peduli Lingkungan Laut', score: 65.2 },
          { no: 15, name: 'Pekon Peduli Lingkungan Darat', score: 68.1 },
          { no: 16, name: 'Pekon Damai Berkeadilan', score: 77.6 },
          { no: 17, name: 'Kemitraan Untuk Pembangunan Pekon', score: 63.8 },
          { no: 18, name: 'Kelembagaan Pekon Dinamis & Budaya Adaptif', score: 76.2 },
        ],
        cat: 'idm',
      },

      modules_enabled: {
        val: {
          show_ticker: true,
          show_sambutan: true,
          show_stats: true,
          show_prayer_times: true,
          show_apbp: true,
          show_officials: true,
          show_layanan: true,
          show_galeri: true,
          show_lapak: true,
          show_polling: true,
          show_map: true,
        },
        cat: 'modules',
      },

      prayer_config: {
        val: {
          mode: 'auto',
          city_id: '1008',
          city_name: 'KAB. PESISIR BARAT, LAMPUNG',
        },
        cat: 'modules',
      },

      prayer_times: {
        val: {
          location: 'Kab. Pesisir Barat (WIB)',
          subuh: '04:42',
          dzuhur: '12:08',
          ashar: '15:32',
          maghrib: '18:14',
          isya: '19:27',
        },
        cat: 'modules',
      },

      data_pekon_title: { val: 'Data Kependudukan & Wilayah', cat: 'data_pekon' },
      data_pekon_subtitle: {
        val: 'Statistik demografi, wilayah pemangku, pendidikan, pekerjaan, agama, dan kelompok umur',
        cat: 'data_pekon',
      },

      format_nomor_surat: { val: '[KODE]/[NOMOR]/WSH-KP/[BULAN_ROMAWI]/[TAHUN]', cat: 'letters' },
      kop_surat_kota: { val: 'KABUPATEN PESISIR BARAT', cat: 'letters' },
    };

    for (const [key, item] of Object.entries(defaultSettings)) {
      await db.upsertSetting(key, item.val, item.cat, tx);
    }

    const annRow = await tx.get('SELECT COUNT(*) AS c FROM announcements');
    if (Number(annRow.c) === 0) {
      const anns = [
        ['Layanan Mandiri Online', 'Warga Pekon Way Sindi Hanuan kini dapat mengajukan surat keterangan secara online melalui menu Layanan Mandiri.', '/layanan', 1],
        ['Transparansi APBP 2026', 'Laporan Anggaran Pendapatan dan Belanja Pekon (APBP) Tahun Anggaran 2026 telah dipublikasikan secara terbuka.', '/apbp', 2],
        ['Jadwal Posyandu & Cek Kesehatan', 'Kegiatan Posyandu Balita dan Lansia dilaksanakan setiap tanggal 10 dan 20 di Balai Pekon Way Sindi Hanuan.', '/berita', 3],
        ['Pariwisata Way Sindi Hanuan', 'Mari kunjungi keindahan Goa Matu, Air Terjun Way Detum, dan pesona alam Sungai Way Hanuan.', '/peta-wisata', 4],
      ];
      for (const a of anns) {
        await tx.run('INSERT INTO announcements (title, content, link_url, is_active, sort_order) VALUES (?, ?, ?, 1, ?)', a);
      }
    }

    const artRow = await tx.get('SELECT COUNT(*) AS c FROM articles');
    if (Number(artRow.c) === 0) {
      const articles = [
        [
          'Penyaluran BLT Dana Pekon Tahap Akhir Tahun di Balai Pekon Way Sindi Hanuan Berjalan Lancar',
          'penyaluran-blt-dana-pekon-way-sindi-hanuan',
          'Berita Pekon',
          'Pemerintah Pekon Way Sindi Hanuan menyalurkan Bantuan Langsung Tunai (BLT-DD) kepada Keluarga Penerima Manfaat dengan tertib dan transparan.',
          'Pemerintah Pekon Way Sindi Hanuan, Kecamatan Karya Penggawa, Kabupaten Pesisir Barat kembali melaksanakan penyaluran Bantuan Langsung Tunai Dana Pekon (BLT-DD) di Balai Pekon Way Sindi Hanuan.\n\nKegiatan ini dihadiri langsung oleh Peratin Pekon Way Sindi Hanuan, Ketua dan anggota LHP, Babinsa, Bhabinkamtibmas, pendamping pekon, serta seluruh kepala pemangku. Proses verifikasi dilakukan secara terbuka agar bantuan tepat sasaran kepada warga yang membutuhkan.\n\nPeratin menyampaikan harapan agar bantuan tersebut dapat membantu meringankan kebutuhan pokok keluarga penerima manfaat sekaligus memperkuat ketahanan ekonomi rumah tangga di pekon.',
          '/uploads/defaults/news-blt.svg',
          'Tim Redaksi Pekon',
          1,
          342,
          '2026-12-15 09:30:00',
        ],
        [
          'Musyawarah Perencanaan Pembangunan Pekon (Musrenbangpek) Penyusunan RKP Tahun Anggaran 2026',
          'musrenbangpek-penyusunan-rkp-2026',
          'Pembangunan',
          'Warga dari seluruh pemangku bersama LHP dan perangkat pekon menyepakati prioritas pembangunan infrastruktur dan pemberdayaan ekonomi.',
          'Bertempat di Balai Kemasyarakatan Pekon Way Sindi Hanuan, telah diselenggarakan Musyawarah Perencanaan Pembangunan Pekon (Musrenbangpek) dalam rangka menetapkan skala prioritas Rencana Kerja Pemerintah (RKP) Pekon.\n\nBeberapa usulan prioritas yang disepakati antara lain perbaikan jalan rabat beton usaha tani di Pemangku II dan III, rehabilitasi saluran drainase lingkungan, penguatan ketahanan pangan hewani dan nabati, serta pengembangan sarana wisata lokal Air Terjun Way Detum.\n\nSeluruh hasil musyawarah akan dituangkan dalam dokumen APBP dan dapat dipantau realisasinya secara terbuka melalui menu Transparansi APBP di website resmi pekon.',
          '/uploads/defaults/news-musyawarah.svg',
          'Sekretariat Pekon',
          1,
          285,
          '2026-12-08 13:15:00',
        ],
        [
          'Pengembangan Ekowisata Air Terjun Way Detum dan Goa Matu Dorong Ekonomi Kreatif Warga',
          'pengembangan-ekowisata-way-detum-dan-goa-matu',
          'Kegiatan',
          'Kelompok Sadar Wisata (Pokdarwis) bersama Karang Taruna menata jalur akses dan lapak UMKM di sekitar kawasan wisata alam Way Sindi Hanuan.',
          'Pekon Way Sindi Hanuan memiliki kekayaan alam unggulan di Kecamatan Karya Penggawa, mulai dari pesona Goa Matu, kejernihan Air Terjun Way Detum, Air Terjun Way Pelimbang, hingga aliran Sungai Way Hanuan.\n\nMelalui sinergi antara Pemerintah Pekon, BUMDes/BUMPekon, Pokdarwis, dan Karang Taruna, dilakukan kegiatan gotong royong penataan jalur trekking, pemasangan papan penunjuk arah, serta penyediaan stan kuliner khas Pesisir Barat bagi pelaku UMKM warga setempat.\n\nWisatawan yang berkunjung diharapkan dapat menikmati keindahan alam sekaligus mendukung perputaran ekonomi masyarakat pekon.',
          '/uploads/defaults/news-wisata.svg',
          'Tim Redaksi Pekon',
          1,
          419,
          '2026-11-28 10:00:00',
        ],
        [
          'Gotong Royong Jumat Bersih & Pembersihan Saluran Irigasi Aliran Way Hanuan',
          'gotong-royong-jumat-bersih-way-hanuan',
          'Kegiatan',
          'Perangkat pekon dan warga seluruh pemangku bersinergi menjaga kebersihan lingkungan dan kelancaran irigasi persawahan.',
          'Dalam rangka menjaga kebersihan lingkungan sekaligus mengantisipasi musim penghujan, Pemerintah Pekon Way Sindi Hanuan bersama seluruh masyarakat melaksanakan aksi gotong royong Jumat Bersih.\n\nFokus kegiatan kali ini adalah pembersihan sedimen saluran irigasi yang terhubung dengan aliran Sungai Way Hanuan serta pemangkasan rumput di sepanjang jalan poros pekon. Partisipasi aktif warga dari Pemangku I sampai Pemangku IV menunjukkan kuatnya semangat kebersamaan di Pekon Way Sindi Hanuan.',
          '/uploads/defaults/banner-pekon.svg',
          'Kaur Umum',
          0,
          198,
          '2026-11-20 08:45:00',
        ],
        [
          'Pelayanan Administrasi Kependudukan & Surat Online Kini Hadir di Website Pekon',
          'pelayanan-administrasi-surat-online-pekon',
          'Pengumuman',
          'Warga kini tidak perlu antre lama; pengajuan surat domisili, SKU, dan SKTM dapat diajukan langsung lewat menu Layanan Mandiri.',
          'Sebagai bentuk transformasi digital pelayanan publik pekon, Pemerintah Pekon Way Sindi Hanuan meluncurkan fitur Layanan Mandiri Online.\n\nWarga cukup memilih jenis surat yang diperlukan, mengisi data diri sesuai KTP/KK, dan mengunggah atau menyebutkan keperluan surat. Sistem akan memberikan kode tiket pelacakan agar warga dapat memantau status pemrosesan surat secara real-time sebelum mengambil surat yang sudah ditandatangani di Kantor Pekon.',
          '/uploads/defaults/news-blt.svg',
          'Operator SID Pekon',
          0,
          512,
          '2026-11-12 11:20:00',
        ],
      ];
      for (const a of articles) {
        await tx.run(
          'INSERT INTO articles (title, slug, category, excerpt, content, image_url, author_name, is_featured, is_published, views, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)',
          a
        );
      }
    }

    const offRow = await tx.get('SELECT COUNT(*) AS c FROM officials');
    if (Number(offRow.c) === 0) {
      const offs = [
        ['Hendra Wijaya, S.Sos', 'NIAP. 1813022007001', 'Peratin (Kepala Pekon)', 'pemerintah', 'Memimpin penyelenggaraan pemerintahan, pembangunan, dan pemberdayaan masyarakat Pekon Way Sindi Hanuan.', '081272003487', '/uploads/defaults/avatar-peratin.svg', 1],
        ['Rizki Pratama, S.E', 'NIAP. 1813022007002', 'Juru Tulis (Sekretaris Pekon)', 'pemerintah', 'Koordinator sekretariat, administrasi pemerintahan, dan pengelolaan dokumen pekon.', '081369001122', '/uploads/defaults/avatar-staff.svg', 2],
        ['Siti Rahmawati, S.Pd', 'NIAP. 1813022007003', 'Kaur Keuangan', 'pemerintah', 'Pengelolaan administrasi keuangan dan pelaporan realisasi APBP Pekon.', '085269002233', '/uploads/defaults/avatar-staff.svg', 3],
        ['Ahmad Fauzi', 'NIAP. 1813022007004', 'Kaur Tata Usaha & Umum', 'pemerintah', 'Pelayanan surat menyurat, kearsipan, aset pekon, dan rumah tangga kantor.', '085269003344', '/uploads/defaults/avatar-staff.svg', 4],
        ['Dedi Setiawan, S.Kom', 'NIAP. 1813022007005', 'Kaur Perencanaan & Operator SID', 'pemerintah', 'Penyusunan RKP, APBP, serta pengelolaan Sistem Informasi Desa/Pekon.', '085369004455', '/uploads/defaults/avatar-staff.svg', 5],
        ['M. Yunus', 'NIAP. 1813022007006', 'Kasi Pemerintahan', 'pemerintah', 'Administrasi kependudukan, pertanahan, ketenteraman, dan ketertiban umum.', '085269005566', '/uploads/defaults/avatar-staff.svg', 6],
        ['Nadia Putri, A.Md', 'NIAP. 1813022007007', 'Kasi Kesejahteraan & Pelayanan', 'pemerintah', 'Pelayanan sosial, pemberdayaan masyarakat, kesehatan, dan kepemudaan.', '085269006677', '/uploads/defaults/avatar-staff.svg', 7],
        ['Suherman', 'NIAP. 1813022007008', 'Kepala Pemangku I (Way Hanuan)', 'pemangku', 'Pelaksana kewilayahan Pemangku I Way Hanuan.', '085269007788', '/uploads/defaults/avatar-staff.svg', 8],
        ['Zulkarnain', 'NIAP. 1813022007009', 'Kepala Pemangku II (Suka Jaya)', 'pemangku', 'Pelaksana kewilayahan Pemangku II Suka Jaya.', '085269008899', '/uploads/defaults/avatar-staff.svg', 9],
        ['Burhanuddin', 'NIAP. 1813022007010', 'Kepala Pemangku III (Pematang Baru)', 'pemangku', 'Pelaksana kewilayahan Pemangku III Pematang Baru.', '085269009900', '/uploads/defaults/avatar-staff.svg', 10],
        ['H. Bustami', 'SK. 1813/LHP/2024', 'Ketua LHP (Lembaga Himpun Pemekonan)', 'lhp', 'Menampung dan menyalurkan aspirasi masyarakat serta mengawasi jalannya pemerintahan pekon.', '081279001100', '/uploads/defaults/avatar-peratin.svg', 11],
        ['Darussalam, S.H', 'SK. 1813/LHP/2024', 'Wakil Ketua LHP', 'lhp', 'Membantu fungsi legislasi dan pengawasan pembangunan pekon.', '081279002200', '/uploads/defaults/avatar-staff.svg', 12],
      ];
      for (const o of offs) {
        await tx.run('INSERT INTO officials (name, nip_niap, position, group_type, bio, phone, photo_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)', o);
      }
    }

    const instRow = await tx.get('SELECT COUNT(*) AS c FROM institutions');
    if (Number(instRow.c) === 0) {
      const insts = [
        ['Lembaga Himpun Pemekonan', 'LHP', 'H. Bustami', 7, 'Lembaga perwakilan masyarakat pekon yang menjalankan fungsi pengawasan, pembahasan peraturan pekon, dan penyaluran aspirasi warga.', 'Musyawarah Pekon, Pengawasan Realisasi APBP, Penyerapan Aspirasi Pemangku', 1],
        ['Tim Penggerak Pemberdayaan & Kesejahteraan Keluarga', 'TP PKK', 'Ny. Rina Hendra', 36, 'Mitra pemerintah pekon dalam memberdayakan keluarga, posyandu balita/lansia, ketahanan pangan pekarangan, dan UMKM ibu rumah tangga.', 'Posyandu Terpadu, Dasawisma, Pelatihan Kuliner Olahan Hasil Kebun', 2],
        ['Karang Taruna Way Sindi Hanuan', 'Karang Taruna', 'Randi Saputra', 48, 'Organisasi kepemudaan pekon yang bergerak di bidang sosial, olahraga, pelestarian budaya, serta pengelolaan wisata alam lokal.', 'Turnamen Olahraga Pemuda, Aksi Sosial Tanggap Bencana, Promosi Wisata Digital', 3],
        ['Satuan Perlindungan Masyarakat', 'LINMAS', 'Samsul Bahri', 16, 'Satuan tugas keamanan, ketenteraman lingkungan, dan siaga tanggap darurat bencana di seluruh pemangku.', 'Ronda Siskamling Terpadu, Pengamanan Acara Pekon, Mitigasi Bencana', 4],
        ['Lembaga Pemberdayaan Masyarakat Pekon', 'LPMP', 'Drs. Hasan Basri', 12, 'Wadah partisipasi masyarakat dalam merencanakan, melaksanakan, dan memelihara hasil pembangunan berbasis gotong royong.', 'Pendampingan Swadaya Pembangunan, Penguatan Kelompok Tani & Nelayan', 5],
      ];
      for (const i of insts) {
        await tx.run('INSERT INTO institutions (name, short_name, leader_name, member_count, description, programs, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)', i);
      }
    }

    const hamRow = await tx.get('SELECT COUNT(*) AS c FROM hamlets');
    if (Number(hamRow.c) === 0) {
      const hams = [
        ['Pemangku I (Way Hanuan)', 'Suherman', 3, 148, 254, 241, 310.5, 'Wilayah pusat pemerintahan pekon, balai pekon, fasilitas pendidikan dasar, dan aliran Sungai Way Hanuan.', 1],
        ['Pemangku II (Suka Jaya)', 'Zulkarnain', 3, 132, 228, 219, 295.0, 'Kawasan permukiman warga dan sentra perkebunan kelapa serta damar mata kucing.', 2],
        ['Pemangku III (Pematang Baru)', 'Burhanuddin', 2, 114, 198, 189, 340.0, 'Kawasan pertanian lahan basah, persawahan, serta jalur akses menuju Air Terjun Way Detum.', 3],
        ['Pemangku IV (Karya Makmur)', 'Arifin', 2, 98, 171, 165, 299.5, 'Wilayah perbukitan, perkebunan kopi/lada, dan kawasan pengembangan ekowisata alam.', 4],
      ];
      for (const h of hams) {
        await tx.run('INSERT INTO hamlets (name, head_name, rt_count, kk_count, male_count, female_count, area_ha, description, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', h);
      }
    }

    const statRow = await tx.get('SELECT COUNT(*) AS c FROM population_stats');
    if (Number(statRow.c) === 0) {
      const statsData = [
        ['jenis_kelamin', 'Laki-Laki', 851, 0, 851, 1],
        ['jenis_kelamin', 'Perempuan', 0, 814, 814, 2],
        ['agama', 'Islam', 840, 804, 1644, 1],
        ['agama', 'Kristen Protestan', 6, 5, 11, 2],
        ['agama', 'Katolik', 3, 3, 6, 3],
        ['agama', 'Hindu / Buddha', 2, 2, 4, 4],
        ['pendidikan', 'Belum / Tidak Sekolah', 92, 85, 177, 1],
        ['pendidikan', 'Tamat SD / Sederajat', 214, 206, 420, 2],
        ['pendidikan', 'SLTP / Sederajat', 198, 191, 389, 3],
        ['pendidikan', 'SLTA / Sederajat', 265, 244, 509, 4],
        ['pendidikan', 'Diploma / Sarjana (D1-S2)', 82, 88, 170, 5],
        ['pekerjaan', 'Petani / Pekebun', 345, 210, 555, 1],
        ['pekerjaan', 'Nelayan / Perikanan', 68, 12, 80, 2],
        ['pekerjaan', 'Wiraswasta / Pedagang', 112, 96, 208, 3],
        ['pekerjaan', 'Pelajar / Mahasiswa', 184, 178, 362, 4],
        ['pekerjaan', 'Mengurus Rumah Tangga', 0, 224, 224, 5],
        ['pekerjaan', 'ASN / TNI / Polri / Perangkat', 44, 38, 82, 6],
        ['pekerjaan', 'Belum / Tidak Bekerja', 98, 56, 154, 7],
        ['umur', '0 - 5 Tahun (Balita)', 78, 74, 152, 1],
        ['umur', '6 - 17 Tahun (Usia Sekolah)', 186, 179, 365, 2],
        ['umur', '18 - 35 Tahun (Pemuda)', 248, 236, 484, 3],
        ['umur', '36 - 59 Tahun (Produktif)', 245, 231, 476, 4],
        ['umur', '60+ Tahun (Lansia)', 94, 94, 188, 5],
        ['warga_negara', 'Warga Negara Indonesia (WNI)', 851, 814, 1665, 1],
        ['warga_negara', 'Warga Negara Asing (WNA)', 0, 0, 0, 2],
      ];
      for (const row of statsData) {
        await tx.run('INSERT INTO population_stats (category, label, male_count, female_count, total_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)', row);
      }
    }

    const apbpRow = await tx.get('SELECT COUNT(*) AS c FROM apbp_items');
    if (Number(apbpRow.c) === 0) {
      const apbpData = [
        [2026, 'pendapatan', '4.1', 'Pendapatan Asli Pekon (PAPek)', 45000000, 38500000, 'Hasil BUMPekon & Pengelolaan Wisata', 1],
        [2026, 'pendapatan', '4.2.1', 'Dana Desa / Dana Pekon (DD)', 895400000, 895400000, 'Transfer APBN Tahap I, II, III', 2],
        [2026, 'pendapatan', '4.2.2', 'Alokasi Dana Pekon (ADP)', 412600000, 371340000, 'Transfer APBD Kab. Pesisir Barat', 3],
        [2026, 'pendapatan', '4.2.3', 'Bagi Hasil Pajak & Retribusi Daerah', 28500000, 24000000, 'Bagi hasil pajak daerah kabupaten', 4],
        [2026, 'belanja', '5.1', 'Bidang Penyelenggaraan Pemerintahan Pekon', 418500000, 389200000, 'Siltap Peratin & Perangkat, Operasional Kantor, SID', 1],
        [2026, 'belanja', '5.2', 'Bidang Pelaksanaan Pembangunan Pekon', 524000000, 486500000, 'Rabat Beton Jalan Usaha Tani, Drainase, Posyandu & Wisata', 2],
        [2026, 'belanja', '5.3', 'Bidang Pembinaan Kemasyarakatan', 118000000, 102400000, 'Karang Taruna, Linmas, LHP, Adat & Keagamaan', 3],
        [2026, 'belanja', '5.4', 'Bidang Pemberdayaan Masyarakat', 165000000, 148000000, 'Pelatihan UMKM, Ketahanan Pangan & Pertanian', 4],
        [2026, 'belanja', '5.5', 'Bidang Penanggulangan Bencana & Mendesak (BLT)', 156000000, 156000000, 'BLT-DD 12 Bulan & Siaga Bencana Alam', 5],
        [2025, 'pendapatan', '4.1', 'Pendapatan Asli Pekon (PAPek)', 38000000, 38000000, 'Realisasi 100%', 1],
        [2025, 'pendapatan', '4.2.1', 'Dana Desa / Dana Pekon (DD)', 864200000, 864200000, 'Realisasi 100%', 2],
        [2025, 'pendapatan', '4.2.2', 'Alokasi Dana Pekon (ADP)', 395000000, 395000000, 'Realisasi 100%', 3],
        [2025, 'belanja', '5.1', 'Bidang Penyelenggaraan Pemerintahan Pekon', 398000000, 394500000, 'Siltap & Operasional', 1],
        [2025, 'belanja', '5.2', 'Bidang Pelaksanaan Pembangunan Pekon', 492000000, 488000000, 'Jalan Lingkungan & Irigasi', 2],
        [2025, 'belanja', '5.3', 'Bidang Pembinaan & Pemberdayaan', 252200000, 249100000, 'Pemberdayaan & Kelembagaan', 3],
        [2025, 'belanja', '5.4', 'Bidang Mendesak & BLT-DD', 155000000, 155000000, 'Tersalurkan penuh', 4],
      ];
      for (const a of apbpData) {
        await tx.run('INSERT INTO apbp_items (fiscal_year, type, code, name, budget_amount, realized_amount, notes, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', a);
      }
    }

    const regRow = await tx.get('SELECT COUNT(*) AS c FROM regulations');
    if (Number(regRow.c) === 0) {
      const regs = [
        ['produk_hukum', 'Peraturan Pekon (Perpek)', '01 Tahun 2026', 2026, 'Anggaran Pendapatan dan Belanja Pekon (APBP) Tahun Anggaran 2026', 'Menetapkan rincian pendapatan, belanja, dan pembiayaan Pekon Way Sindi Hanuan Tahun 2026.', '2026-01-10'],
        ['produk_hukum', 'Peraturan Pekon (Perpek)', '04 Tahun 2025', 2025, 'Rencana Kerja Pemerintah Pekon (RKPPek) Tahun 2026', 'Dokumen perencanaan pembangunan tahunan Pekon Way Sindi Hanuan hasil Musrenbangpek.', '2025-10-15'],
        ['produk_hukum', 'Keputusan Peratin', '12 Tahun 2026', 2026, 'Penetapan Keluarga Penerima Manfaat (KPM) BLT Dana Pekon Tahun 2026', 'Daftar resmi KPM hasil verifikasi musyawarah pekon khusus.', '2026-01-22'],
        ['informasi_publik', 'Laporan Keuangan', 'LK-APBP/2025', 2025, 'Laporan Realisasi Pelaksanaan APBP Tahun Anggaran 2025', 'Dokumen pertanggungjawaban realisasi anggaran pekon tahun 2025 untuk keterbukaan publik.', '2026-02-05'],
        ['informasi_publik', 'SK PPID Pekon', 'PPID-02/2026', 2026, 'Daftar Informasi Publik (DIP) Pemerintah Pekon Way Sindi Hanuan', 'Panduan jenis informasi berkala, serta merta, dan tersedia setiap saat bagi warga.', '2026-02-15'],
      ];
      for (const r of regs) {
        await tx.run('INSERT INTO regulations (category, doc_type, doc_number, year, title, description, published_date) VALUES (?, ?, ?, ?, ?, ?, ?)', r);
      }
    }

    const placeRow = await tx.get('SELECT COUNT(*) AS c FROM places');
    if (Number(placeRow.c) === 0) {
      const places = [
        ['Kantor Pemerintah Pekon Way Sindi Hanuan', 'kantor', 'Pusat pelayanan administrasi pemerintahan dan pelayanan mandiri warga Pekon Way Sindi Hanuan.', 'Jl. Lintas Barat Pekon Way Sindi Hanuan, Pemangku I', -5.0683, 103.9250, 'Layanan Publik Gratis', 'Senin-Jumat 08:00-15:30 WIB', '/uploads/defaults/news-blt.svg'],
        ['Air Terjun Way Detum', 'wisata', 'Destinasi wisata alam air terjun bertingkat dengan udara pegunungan sejuk dan aliran air jernih di kawasan Way Sindi Hanuan.', 'Kawasan Hulu Pemangku III, Pekon Way Sindi Hanuan', -5.0615, 103.9345, 'Rp 5.000 / Pengunjung', '07:00 - 17:00 WIB', '/uploads/defaults/news-wisata.svg'],
        ['Goa Matu', 'wisata', 'Situs wisata alam dan sejarah khas pesisir barat yang menyuguhkan panorama bebatuan alami dan pesona hutan pesisir.', 'Perbatasan Pesisir Way Sindi Hanuan, Karya Penggawa', -5.0728, 103.9162, 'Rp 10.000 / Pengunjung', '07:30 - 17:30 WIB', '/uploads/defaults/banner-pekon.svg'],
        ['Air Terjun Way Pelimbang & Sungai Way Hanuan', 'wisata', 'Kawasan aliran sungai jernih dan air terjun alami yang cocok untuk wisata keluarga dan edukasi lingkungan.', 'Pemangku I & IV, Pekon Way Sindi Hanuan', -5.0642, 103.9295, 'Gratis / Parkir Rp 5.000', 'Setiap Hari', '/uploads/defaults/news-wisata.svg'],
        ['Puskespek / Poskesdes Way Sindi Hanuan', 'kesehatan', 'Fasilitas kesehatan dasar bagi ibu hamil, balita, lansia, dan pelayanan kesehatan masyarakat pekon.', 'Pemangku I Way Hanuan', -5.0691, 103.9238, 'BPJS / Layanan Dasar', '08:00 - 14:00 WIB', '/uploads/defaults/news-musyawarah.svg'],
        ['SDN Way Sindi Hanuan', 'pendidikan', 'Sekolah Dasar Negeri yang melayani pendidikan anak-anak di Pekon Way Sindi Hanuan dan sekitarnya.', 'Pemangku I Way Hanuan', -5.0672, 103.9261, 'Sekolah Negeri', '07:00 - 13:00 WIB', '/uploads/defaults/news-musyawarah.svg'],
      ];
      for (const p of places) {
        await tx.run('INSERT INTO places (name, category, description, address, lat, lng, ticket_info, open_hours, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', p);
      }
    }

    const lapakRow = await tx.get('SELECT COUNT(*) AS c FROM lapak_products');
    if (Number(lapakRow.c) === 0) {
      const lapaks = [
        ['Kopi Robusta Asli Karya Penggawa (250g)', 'Kelompok Tani Harapan Maju', '6281272003487', 35000, 'bungkus', 'Perkebunan', 'Biji kopi robusta pilihan hasil panen kebun warga Pemangku IV dengan sangrai medium-dark beraroma khas.', '/uploads/defaults/umkm-sample.svg'],
        ['Minyak Kelapa Murni / VCO Way Sindi (500ml)', 'UMKM Ibu PKK Pemangku II', '6285269002233', 45000, 'botol', 'Olahan Pangan', 'Virgin Coconut Oil diolah higienis dari kelapa segar pesisir barat tanpa bahan pengawet.', '/uploads/defaults/umkm-sample.svg'],
        ['Gula Aren Cetak Asli Pemangku III', 'Bapak Sutrisno', '6285269003344', 28000, 'kg', 'Kuliner & Hasil Bumi', 'Gula aren murni hasil sadapan nira alami, wangi dan manis legit untuk bahan kue maupun minuman.', '/uploads/defaults/umkm-sample.svg'],
        ['Keripik Pisang Kepok Aneka Rasa', 'Dapur Kreasi Pemuda', '6285369004455', 15000, 'pouch', 'Makanan Ringan', 'Olahan pisang kepok lokal renyah tersedia varian original manis, cokelat, dan balado.', '/uploads/defaults/umkm-sample.svg'],
      ];
      for (const l of lapaks) {
        await tx.run('INSERT INTO lapak_products (product_name, seller_name, seller_phone, price, unit, category, description, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', l);
      }
    }

    const albRow = await tx.get('SELECT COUNT(*) AS c FROM gallery_albums');
    if (Number(albRow.c) === 0) {
      const r1 = await tx.insert(
        'INSERT INTO gallery_albums (title, description, cover_url, event_date) VALUES (?, ?, ?, ?)',
        [
          'Kegiatan Pemerintahan & Penyaluran BLT-DD',
          'Dokumentasi pelayanan warga, musyawarah pekon, dan penyaluran bantuan sosial di Balai Pekon.',
          '/uploads/defaults/news-blt.svg',
          '2026-12-15',
        ]
      );
      const r2 = await tx.insert(
        'INSERT INTO gallery_albums (title, description, cover_url, event_date) VALUES (?, ?, ?, ?)',
        [
          'Pesona Alam & Wisata Way Sindi Hanuan',
          'Keindahan Air Terjun Way Detum, Goa Matu, serta aliran jernih Sungai Way Hanuan.',
          '/uploads/defaults/news-wisata.svg',
          '2026-11-28',
        ]
      );
      await tx.run('INSERT INTO gallery_photos (album_id, caption, image_url, sort_order) VALUES (?, ?, ?, ?)', [r1.lastInsertRowid, 'Penyaluran Bantuan Warga di Balai Pekon', '/uploads/defaults/news-blt.svg', 1]);
      await tx.run('INSERT INTO gallery_photos (album_id, caption, image_url, sort_order) VALUES (?, ?, ?, ?)', [r1.lastInsertRowid, 'Rapat Musyawarah RKP Pekon Bersama LHP', '/uploads/defaults/news-musyawarah.svg', 2]);
      await tx.run('INSERT INTO gallery_photos (album_id, caption, image_url, sort_order) VALUES (?, ?, ?, ?)', [r2.lastInsertRowid, 'Panorama Alam Air Terjun Way Detum', '/uploads/defaults/news-wisata.svg', 1]);
      await tx.run('INSERT INTO gallery_photos (album_id, caption, image_url, sort_order) VALUES (?, ?, ?, ?)', [r2.lastInsertRowid, 'Lanskap Hijau Pekon Way Sindi Hanuan', '/uploads/defaults/banner-pekon.svg', 2]);
    }

    const ltRow = await tx.get('SELECT COUNT(*) AS c FROM letter_types');
    let lt1Id = 1;
    let lt2Id = 2;
    if (Number(ltRow.c) === 0) {
      const lt1 = await tx.insert(
        'INSERT INTO letter_types (code, name, description, requirements, template_body) VALUES (?, ?, ?, ?, ?)',
        ['470', 'Surat Keterangan Domisili', 'Surat resmi menerangkan alamat tempat tinggal penduduk di wilayah Pekon Way Sindi Hanuan.', JSON.stringify(['Fotokopi KTP / KIA', 'Fotokopi Kartu Keluarga (KK)', 'Pengantar Kepala Pemangku']), 'Dengan ini menerangkan bahwa yang bersangkutan benar-benar berdomisili dan bertempat tinggal di wilayah Pekon Way Sindi Hanuan, Kecamatan Karya Penggawa, Kabupaten Pesisir Barat.']
      );
      const lt2 = await tx.insert(
        'INSERT INTO letter_types (code, name, description, requirements, template_body) VALUES (?, ?, ?, ?, ?)',
        ['503', 'Surat Keterangan Usaha (SKU)', 'Surat keterangan legalitas usaha mikro/kecil warga untuk pengajuan perbankan atau perizinan.', JSON.stringify(['Fotokopi KTP Pemohon', 'Fotokopi KK', 'Nama & Alamat Jenis Usaha']), 'Dengan ini menerangkan bahwa warga tersebut di atas benar memiliki dan menjalankan usaha produktif di wilayah Pekon Way Sindi Hanuan.']
      );
      lt1Id = lt1.lastInsertRowid;
      lt2Id = lt2.lastInsertRowid;
      await tx.run(
        'INSERT INTO letter_types (code, name, description, requirements, template_body) VALUES (?, ?, ?, ?, ?)',
        ['401', 'Surat Keterangan Tidak Mampu (SKTM)', 'Surat pengantar keringanan biaya pendidikan, beasiswa, atau layanan kesehatan.', JSON.stringify(['Fotokopi KTP & KK', 'Surat Pengantar Pemangku', 'Keterangan Keperluan (Beasiswa/Kesehatan)']), 'Dengan ini menerangkan bahwa keluarga tersebut tergolong keluarga kurang mampu secara ekonomi dan memerlukan bantuan/keringanan sesuai keperluan.']
      );
      await tx.run(
        'INSERT INTO letter_types (code, name, description, requirements, template_body) VALUES (?, ?, ?, ?, ?)',
        ['300', 'Surat Pengantar SKCK', 'Surat pengantar dari Pemerintah Pekon untuk pengurusan Surat Keterangan Catatan Kepolisian.', JSON.stringify(['Fotokopi KTP', 'Fotokopi KK', 'Pas Foto 4x6 (untuk dibawa ke Polsek)']), 'Dengan ini menerangkan bahwa yang bersangkutan berkelakuan baik selama bermukim di Pekon Way Sindi Hanuan.']
      );
      await tx.run(
        'INSERT INTO letter_types (code, name, description, requirements, template_body) VALUES (?, ?, ?, ?, ?)',
        ['474', 'Surat Keterangan Kelahiran / Kematian', 'Surat pengantar pencatatan sipil peristiwa kelahiran atau kematian di Disdukcapil.', JSON.stringify(['Fotokopi KTP Pelapor & Saksi', 'Fotokopi KK', 'Surat Keterangan Bidan/Puskesmas']), 'Dengan ini menerangkan peristiwa kependudukan warga di wilayah Pekon Way Sindi Hanuan untuk diproses lebih lanjut di Dinas Dukcapil.']
      );
    }

    const reqRow = await tx.get('SELECT COUNT(*) AS c FROM service_requests');
    if (Number(reqRow.c) === 0) {
      await tx.run(
        'INSERT INTO service_requests (ticket_code, letter_type_id, applicant_name, nik, kk_number, phone, address, purpose, status, letter_number, admin_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ['SRT-2026-0001', lt1Id, 'Budi Santoso', '1813021504900001', '1813021001120004', '085269112233', 'Pemangku I Way Hanuan', 'Persyaratan melamar pekerjaan di Krui', 'selesai', '470/001/WSH-KP/XII/2026', 'Surat sudah ditandatangani Peratin, silakan diambil di Kantor Pekon.']
      );
      await tx.run(
        'INSERT INTO service_requests (ticket_code, letter_type_id, applicant_name, nik, kk_number, phone, address, purpose, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ['SRT-2026-0002', lt2Id, 'Siti Aminah', '1813025208920002', '1813021001120009', '081379223344', 'Pemangku II Suka Jaya', 'Pengajuan KUR BRI untuk usaha warung sembako', 'diproses']
      );
    }

    const compRow = await tx.get('SELECT COUNT(*) AS c FROM complaints');
    if (Number(compRow.c) === 0) {
      await tx.run(
        'INSERT INTO complaints (ticket_code, reporter_name, phone, category, subject, message, location, status, admin_response) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ['ADU-2026-001', 'Rahmat Hidayat', '085279445566', 'Infrastruktur', 'Lampu Jalan Pemangku II Padam', 'Mohon perbaikan dua titik lampu penerangan jalan di dekat pertigaan Pemangku II karena gelap saat malam.', 'Pemangku II Suka Jaya', 'ditindaklanjuti', 'Laporan telah diterima Kasi Pembangunan. Tim teknis akan melakukan pengecekan kabel dan penggantian lampu minggu ini.']
      );
    }

    const pollRow = await tx.get('SELECT COUNT(*) AS c FROM polls');
    if (Number(pollRow.c) === 0) {
      const pRes = await tx.insert('INSERT INTO polls (question, is_active) VALUES (?, 1)', [
        'Bagaimana penilaian Anda terhadap pelayanan administrasi & transparansi di Pekon Way Sindi Hanuan?',
      ]);
      await tx.run('INSERT INTO poll_options (poll_id, label, votes) VALUES (?, ?, ?)', [pRes.lastInsertRowid, 'Sangat Baik & Cepat', 42]);
      await tx.run('INSERT INTO poll_options (poll_id, label, votes) VALUES (?, ?, ?)', [pRes.lastInsertRowid, 'Baik', 19]);
      await tx.run('INSERT INTO poll_options (poll_id, label, votes) VALUES (?, ?, ?)', [pRes.lastInsertRowid, 'Cukup Baik', 6]);
      await tx.run('INSERT INTO poll_options (poll_id, label, votes) VALUES (?, ?, ?)', [pRes.lastInsertRowid, 'Perlu Ditingkatkan', 2]);
    }
  });
}

function ensureReady() {
  if (!readyPromise) {
    readyPromise = seedDatabase().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('Database seeded successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedDatabase, ensureReady };
