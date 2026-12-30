const fs = require('node:fs');
const path = require('node:path');

const PG_URL =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.SUPABASE_DB_URL ||
  '';

const IS_POSTGRES = Boolean(PG_URL);

let pgPool = null;
let sqliteDb = null;

const DB_DIR = path.resolve(__dirname, '..', 'database');
const DB_PATH = path.join(DB_DIR, 'pekon.sqlite');

function getPgPool() {
  if (!pgPool) {
    const { Pool } = require('pg');
    const isLocal = /localhost|127\.0\.0\.1/i.test(PG_URL);
    pgPool = new Pool({
      connectionString: PG_URL,
      max: 5,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 10000,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }
  return pgPool;
}

function getSqliteDb() {
  if (!sqliteDb) {
    const { DatabaseSync } = require('node:sqlite');
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    sqliteDb = new DatabaseSync(DB_PATH);
    sqliteDb.exec('PRAGMA journal_mode = WAL;');
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
  }
  return sqliteDb;
}

function toPgSql(sql) {
  let index = 0;
  let inSingleQuote = false;
  let out = '';
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === '?' && !inSingleQuote) {
      index += 1;
      out += `$${index}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function makePgRunner(client) {
  return {
    async all(sql, params = []) {
      const res = await client.query(toPgSql(sql), params);
      return res.rows;
    },
    async get(sql, params = []) {
      const res = await client.query(toPgSql(sql), params);
      return res.rows[0] || null;
    },
    async run(sql, params = []) {
      const res = await client.query(toPgSql(sql), params);
      return { changes: res.rowCount || 0 };
    },
    async insert(sql, params = []) {
      const pgQuery = toPgSql(sql).trim().replace(/;$/, '');
      const withReturning = /\bRETURNING\b/i.test(pgQuery) ? pgQuery : `${pgQuery} RETURNING id`;
      const res = await client.query(withReturning, params);
      return { lastInsertRowid: res.rows[0]?.id ?? null, changes: res.rowCount || 0 };
    },
  };
}

function makeSqliteRunner(sdb) {
  return {
    async all(sql, params = []) {
      return sdb.prepare(sql).all(...params);
    },
    async get(sql, params = []) {
      return sdb.prepare(sql).get(...params) || null;
    },
    async run(sql, params = []) {
      const r = sdb.prepare(sql).run(...params);
      return { changes: Number(r.changes || 0) };
    },
    async insert(sql, params = []) {
      const r = sdb.prepare(sql).run(...params);
      return { lastInsertRowid: Number(r.lastInsertRowid), changes: Number(r.changes || 0) };
    },
  };
}

async function all(sql, params = []) {
  if (IS_POSTGRES) return makePgRunner(getPgPool()).all(sql, params);
  return makeSqliteRunner(getSqliteDb()).all(sql, params);
}

async function get(sql, params = []) {
  if (IS_POSTGRES) return makePgRunner(getPgPool()).get(sql, params);
  return makeSqliteRunner(getSqliteDb()).get(sql, params);
}

async function run(sql, params = []) {
  if (IS_POSTGRES) return makePgRunner(getPgPool()).run(sql, params);
  return makeSqliteRunner(getSqliteDb()).run(sql, params);
}

async function insert(sql, params = []) {
  if (IS_POSTGRES) return makePgRunner(getPgPool()).insert(sql, params);
  return makeSqliteRunner(getSqliteDb()).insert(sql, params);
}

async function transaction(fn) {
  if (IS_POSTGRES) {
    const client = await getPgPool().connect();
    try {
      await client.query('BEGIN');
      const result = await fn(makePgRunner(client));
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } else {
    const sdb = getSqliteDb();
    sdb.exec('BEGIN');
    try {
      const result = await fn(makeSqliteRunner(sdb));
      sdb.exec('COMMIT');
      return result;
    } catch (err) {
      sdb.exec('ROLLBACK');
      throw err;
    }
  }
}

function buildSchemaSql(isPg) {
  const PK = isPg ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  const FLOAT_TYPE = isPg ? 'DOUBLE PRECISION' : 'REAL';
  const NOW_DEFAULT = isPg ? "CURRENT_TIMESTAMP::TEXT" : "(datetime('now'))";

  return `
    CREATE TABLE IF NOT EXISTS users (
      id ${PK},
      username TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT,
      role TEXT NOT NULL DEFAULT 'admin',
      password_hash TEXT NOT NULL,
      avatar_url TEXT,
      created_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT},
      updated_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT}
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      updated_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT}
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id ${PK},
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      link_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT}
    );

    CREATE TABLE IF NOT EXISTS articles (
      id ${PK},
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
      published_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT},
      created_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT},
      updated_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT}
    );

    CREATE TABLE IF NOT EXISTS officials (
      id ${PK},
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
      id ${PK},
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
      id ${PK},
      name TEXT NOT NULL,
      head_name TEXT NOT NULL,
      rt_count INTEGER NOT NULL DEFAULT 0,
      kk_count INTEGER NOT NULL DEFAULT 0,
      male_count INTEGER NOT NULL DEFAULT 0,
      female_count INTEGER NOT NULL DEFAULT 0,
      area_ha ${FLOAT_TYPE} NOT NULL DEFAULT 0,
      description TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS population_stats (
      id ${PK},
      category TEXT NOT NULL,
      label TEXT NOT NULL,
      male_count INTEGER NOT NULL DEFAULT 0,
      female_count INTEGER NOT NULL DEFAULT 0,
      total_count INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS apbp_items (
      id ${PK},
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
      id ${PK},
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
      id ${PK},
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'wisata',
      description TEXT NOT NULL,
      address TEXT,
      lat ${FLOAT_TYPE} NOT NULL,
      lng ${FLOAT_TYPE} NOT NULL,
      ticket_info TEXT,
      open_hours TEXT,
      image_url TEXT,
      is_published INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS lapak_products (
      id ${PK},
      product_name TEXT NOT NULL,
      seller_name TEXT NOT NULL,
      seller_phone TEXT NOT NULL,
      price BIGINT NOT NULL DEFAULT 0,
      unit TEXT DEFAULT 'pcs',
      category TEXT DEFAULT 'Kuliner & Hasil Bumi',
      description TEXT,
      image_url TEXT,
      is_available INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT}
    );

    CREATE TABLE IF NOT EXISTS gallery_albums (
      id ${PK},
      title TEXT NOT NULL,
      description TEXT,
      cover_url TEXT,
      event_date TEXT,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT}
    );

    CREATE TABLE IF NOT EXISTS gallery_photos (
      id ${PK},
      album_id INTEGER NOT NULL REFERENCES gallery_albums(id) ON DELETE CASCADE,
      caption TEXT,
      image_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS letter_types (
      id ${PK},
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      requirements TEXT NOT NULL DEFAULT '[]',
      template_body TEXT,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS service_requests (
      id ${PK},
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
      created_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT},
      updated_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT}
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id ${PK},
      ticket_code TEXT UNIQUE NOT NULL,
      reporter_name TEXT NOT NULL,
      phone TEXT,
      category TEXT NOT NULL DEFAULT 'Pelayanan Publik',
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      location TEXT,
      status TEXT NOT NULL DEFAULT 'baru',
      admin_response TEXT,
      created_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT},
      updated_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT}
    );

    CREATE TABLE IF NOT EXISTS polls (
      id ${PK},
      question TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT}
    );

    CREATE TABLE IF NOT EXISTS poll_options (
      id ${PK},
      poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      votes INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS guestbook (
      id ${PK},
      name TEXT NOT NULL,
      institution TEXT,
      phone TEXT,
      purpose TEXT NOT NULL,
      meet_with TEXT,
      visit_date TEXT NOT NULL DEFAULT ${NOW_DEFAULT}
    );

    CREATE TABLE IF NOT EXISTS residents (
      id ${PK},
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
      created_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT},
      updated_at TEXT NOT NULL DEFAULT ${NOW_DEFAULT}
    );
  `;
}

async function initSchema() {
  const ddl = buildSchemaSql(IS_POSTGRES);
  if (IS_POSTGRES) {
    await getPgPool().query(ddl);
  } else {
    getSqliteDb().exec(ddl);
  }
}

async function getAllSettings() {
  const rows = await all('SELECT key, value, category FROM settings');
  const result = {};
  for (const row of rows) {
    try {
      result[row.key] = JSON.parse(row.value);
    } catch {
      result[row.key] = row.value;
    }
  }
  return result;
}

async function upsertSetting(key, value, category = 'general', runner = null) {
  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  const sql = `
    INSERT INTO settings (key, value, category, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      category = excluded.category,
      updated_at = CURRENT_TIMESTAMP
  `;
  if (runner) {
    await runner.run(sql, [key, serialized, category]);
  } else {
    await run(sql, [key, serialized, category]);
  }
}

module.exports = {
  IS_POSTGRES,
  DB_PATH,
  all,
  get,
  run,
  insert,
  transaction,
  initSchema,
  getAllSettings,
  upsertSetting,
  buildSchemaSql,
};
