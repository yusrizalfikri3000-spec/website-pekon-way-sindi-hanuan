-- Skema Database PostgreSQL untuk Supabase (Pekon Way Sindi Hanuan)
-- Catatan: Aplikasi juga membuat tabel dan mengisi data awal secara otomatis saat pertama dijalankan.
-- File ini disediakan sebagai referensi atau jika ingin menjalankan skema secara manual di Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'admin',
  password_hash TEXT NOT NULL,
  avatar_url TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT
);

CREATE TABLE IF NOT EXISTS announcements (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  link_url TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT
);

CREATE TABLE IF NOT EXISTS articles (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL DEFAULT 'Berita Pekon',
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL,
  image_url TEXT,
  author_name TEXT NOT NULL DEFAULT 'Admin Pekon',
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  views INTEGER NOT NULL DEFAULT 0,
  published_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT
);

CREATE TABLE IF NOT EXISTS officials (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  nip_niap TEXT,
  position TEXT NOT NULL,
  group_type TEXT NOT NULL DEFAULT 'pemerintah',
  bio TEXT,
  phone TEXT,
  photo_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS institutions (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT,
  leader_name TEXT,
  member_count INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL,
  programs TEXT,
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS hamlets (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  head_name TEXT NOT NULL,
  rt_count INTEGER NOT NULL DEFAULT 0,
  kk_count INTEGER NOT NULL DEFAULT 0,
  male_count INTEGER NOT NULL DEFAULT 0,
  female_count INTEGER NOT NULL DEFAULT 0,
  area_ha DOUBLE PRECISION NOT NULL DEFAULT 0,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS population_stats (
  id SERIAL PRIMARY KEY,
  category TEXT NOT NULL,
  label TEXT NOT NULL,
  male_count INTEGER NOT NULL DEFAULT 0,
  female_count INTEGER NOT NULL DEFAULT 0,
  total_count INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS apbp_items (
  id SERIAL PRIMARY KEY,
  fiscal_year INTEGER NOT NULL,
  type TEXT NOT NULL,
  code TEXT,
  name TEXT NOT NULL,
  budget_amount BIGINT NOT NULL DEFAULT 0,
  realized_amount BIGINT NOT NULL DEFAULT 0,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS regulations (
  id SERIAL PRIMARY KEY,
  category TEXT NOT NULL DEFAULT 'produk_hukum',
  doc_type TEXT NOT NULL,
  doc_number TEXT NOT NULL,
  year INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT,
  published_date TEXT,
  is_published INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS places (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'wisata',
  description TEXT NOT NULL,
  address TEXT,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  ticket_info TEXT,
  open_hours TEXT,
  image_url TEXT,
  is_published INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS lapak_products (
  id SERIAL PRIMARY KEY,
  product_name TEXT NOT NULL,
  seller_name TEXT NOT NULL,
  seller_phone TEXT NOT NULL,
  price BIGINT NOT NULL DEFAULT 0,
  unit TEXT DEFAULT 'pcs',
  category TEXT DEFAULT 'Kuliner & Hasil Bumi',
  description TEXT,
  image_url TEXT,
  is_available INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT
);

CREATE TABLE IF NOT EXISTS gallery_albums (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  cover_url TEXT,
  event_date TEXT,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT
);

CREATE TABLE IF NOT EXISTS gallery_photos (
  id SERIAL PRIMARY KEY,
  album_id INTEGER NOT NULL REFERENCES gallery_albums(id) ON DELETE CASCADE,
  caption TEXT,
  image_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS letter_types (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  requirements TEXT NOT NULL DEFAULT '[]',
  template_body TEXT,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS service_requests (
  id SERIAL PRIMARY KEY,
  ticket_code TEXT UNIQUE NOT NULL,
  letter_type_id INTEGER NOT NULL REFERENCES letter_types(id),
  applicant_name TEXT NOT NULL,
  nik TEXT NOT NULL,
  kk_number TEXT,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  purpose TEXT NOT NULL,
  extra_data TEXT DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'menunggu',
  letter_number TEXT,
  admin_notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT
);

CREATE TABLE IF NOT EXISTS complaints (
  id SERIAL PRIMARY KEY,
  ticket_code TEXT UNIQUE NOT NULL,
  reporter_name TEXT NOT NULL,
  phone TEXT,
  category TEXT NOT NULL DEFAULT 'Pelayanan Publik',
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'baru',
  admin_response TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT
);

CREATE TABLE IF NOT EXISTS polls (
  id SERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT
);

CREATE TABLE IF NOT EXISTS poll_options (
  id SERIAL PRIMARY KEY,
  poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  votes INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS guestbook (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  institution TEXT,
  phone TEXT,
  purpose TEXT NOT NULL,
  meet_with TEXT,
  visit_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT
);

CREATE TABLE IF NOT EXISTS residents (
  id SERIAL PRIMARY KEY,
  nik TEXT UNIQUE NOT NULL,
  kk_number TEXT NOT NULL,
  full_name TEXT NOT NULL,
  hamlet_id INTEGER NOT NULL REFERENCES hamlets(id),
  rt TEXT NOT NULL DEFAULT '01',
  gender TEXT NOT NULL DEFAULT 'Laki-Laki',
  birth_place TEXT DEFAULT '',
  birth_date TEXT NOT NULL DEFAULT '1990-01-01',
  religion TEXT NOT NULL DEFAULT 'Islam',
  education TEXT NOT NULL DEFAULT 'SLTA / Sederajat',
  occupation TEXT NOT NULL DEFAULT 'Petani / Pekebun',
  citizenship TEXT NOT NULL DEFAULT 'Warga Negara Indonesia (WNI)',
  marital_status TEXT NOT NULL DEFAULT 'Kawin',
  family_role TEXT NOT NULL DEFAULT 'Kepala Keluarga',
  phone TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'aktif',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::TEXT
);
