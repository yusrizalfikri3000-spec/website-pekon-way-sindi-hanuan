# Website Resmi Pemerintah Pekon Way Sindi Hanuan

Aplikasi Web Sistem Informasi Desa/Pekon lengkap (**Frontend + Backend + SQLite Database + Dashboard Admin CMS**) untuk **Pekon Way Sindi Hanuan**, Kecamatan Karya Penggawa, Kabupaten Pesisir Barat, Provinsi Lampung.

## Fitur Utama

### 1. Halaman Publik (Frontend)
- **Beranda**: Hero Slider Berita, Statistik Penduduk Ringkas, Sambutan Peratin, Running Text *Sekilas Info*, Berita Pekon Terbaru, Widget Layanan Mandiri, Jadwal Sholat, Jam Kerja & Peta Mini Kantor Pekon, Jajak Pendapat (Polling) Warga, Carousel Aparatur Pekon, Ringkasan Transparansi APBP, dan Lapak UMKM.
- **Profil Pekon**: Sejarah & Gambaran Umum, Letak & Batas Wilayah, Visi & Misi, Status IDM, serta 18 Tujuan SDGs Pekon.
- **Pemerintahan & Lembaga**: Daftar Aparatur Pemerintah Pekon, Kepala Pemangku, Bagan SOTK, LHP (Lembaga Himpun Pemekonan), serta Lembaga Kemasyarakatan (TP PKK, Karang Taruna, LINMAS, LPMP).
- **Data Pekon**: Grafik & Tabel interaktif Wilayah Pemangku, Pendidikan, Pekerjaan, Agama, Jenis Kelamin, Kelompok Umur, dan Kewarganegaraan.
- **Transparansi APBP & Regulasi**: Anggaran dan realisasi Pendapatan & Pembelanjaan Pekon per tahun + Produk Hukum & Informasi Publik (PPID).
- **Layanan Mandiri & Pengaduan**: Pengajuan surat keterangan online (dapat kode tiket pelacakan), Lacak Status Surat via NIK/Tiket, Pengaduan & Aspirasi Masyarakat, serta Buku Tamu Digital.
- **Jelajah Pekon**: Peta Interaktif (Leaflet) lokasi fasilitas & destinasi wisata (Air Terjun Way Detum, Goa Matu, Way Pelimbang, Sungai Way Hanuan), Lapak UMKM (pesan langsung via WhatsApp), dan Album Galeri Foto.

### 2. Dashboard Admin CMS (`/admin`)
Seluruh informasi website dapat diubah langsung dari Dashboard Admin tanpa menyentuh kode:
- **Pengaturan Website Pekon**: Identitas pekon, kontak, alamat, jam kerja, koordinat peta, upload logo & banner, color picker tema warna, sosial media, sambutan Peratin, sejarah, visi-misi, IDM, SDGs, jadwal sholat, format nomor surat, serta tombol aktif/nonaktif widget halaman depan.
- **Manajemen Konten**: CRUD Berita & Sekilas Info, Aparatur & Lembaga, Wilayah Pemangku & Statistik Penduduk, APBP, Regulasi & PPID, Titik Peta & Wisata, Lapak UMKM, serta Album Galeri Foto.
- **Layanan Surat & Cetak Resmi**: Proses permohonan surat warga, isi nomor surat & catatan, serta **Cetak Surat Resmi berkop Pemerintah Pekon Way Sindi Hanuan**.
- **Akun & Keamanan**: Ubah password admin dan tambah operator baru.

## Cara Menjalankan

### Mode Produksi / Satu Server (Direkomendasikan)
```bash
npm run build
npm start
```
Buka browser ke `http://localhost:5000` (Website Publik) dan `http://localhost:5000/admin` (Panel Admin).

### Mode Pengembangan (Development)
```bash
npm run dev
```
- Frontend Vite: `http://localhost:5173`
- Backend API Express: `http://localhost:5000`

### Deploy Online Gratis (Vercel + Supabase, Tanpa Kartu Kredit)
Project ini sudah siap dijalankan di **Vercel** (Serverless API + React Frontend) dengan database **Supabase (PostgreSQL + Storage)** secara gratis tanpa kartu kredit:

1. **Buat Database di Supabase (Gratis)**:
   - Buka [supabase.com](https://supabase.com), login menggunakan GitHub, lalu klik **New Project**.
   - Masuk ke **Project Settings → Database → Connection string (URI)** (pilih **Transaction Pooler** port `6543` agar optimal untuk Vercel Serverless) dan salin `DATABASE_URL`.
   - *(Opsional untuk upload file gambar)*: Masuk ke **Project Settings → API**, salin **Project URL** (`SUPABASE_URL`) dan **service_role secret** (`SUPABASE_SERVICE_ROLE_KEY`).
   - *(Catatan: Semua tabel & data awal Pekon Way Sindi Hanuan dibuat otomatis oleh aplikasi saat pertama kali dibuka, atau Anda juga dapat menjalankan `supabase/schema.sql` di SQL Editor Supabase).*
2. **Deploy di Vercel (Gratis)**:
   - Buka [vercel.com](https://vercel.com), login menggunakan GitHub, klik **Add New → Project**, lalu import repository **`website-pekon-way-sindi-hanuan`**.
   - Pada bagian **Environment Variables**, tambahkan:
     - `DATABASE_URL` = *(paste connection string Supabase)*
     - `PEKON_JWT_SECRET` = *(isi teks rahasia acak panjang)*
     - `SUPABASE_URL` = *(opsional, Project URL Supabase)*
     - `SUPABASE_SERVICE_ROLE_KEY` = *(opsional, service_role key Supabase)*
   - Klik **Deploy**. Website publik dan `/admin` langsung online 24 jam!

## Akun Login Admin Default
- **URL Admin**: `/admin/login`
- **Username**: `admin`
- **Password**: `admin123`

> **Penting**: Segera ubah password di menu **Akun & Keamanan Admin** setelah login pertama kali.

## Struktur Folder
- `backend/src/server.js` — Server Express & static hosting
- `backend/src/db.js` — Koneksi & skema database SQLite (`node:sqlite`)
- `backend/src/seed.js` — Inisialisasi data awal Pekon Way Sindi Hanuan
- `backend/database/pekon.sqlite` — File database SQLite persisten
- `backend/uploads/` — Penyimpanan file gambar & dokumen yang diunggah dari Admin
- `frontend/` — Aplikasi React + Vite + Tailwind CSS + Leaflet
