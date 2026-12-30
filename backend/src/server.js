const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('node:path');
const fs = require('node:fs');

const { IS_POSTGRES } = require('./db');
const { ensureReady } = require('./seed');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads locally (and defaults fallback)
const uploadsDir = path.resolve(__dirname, '..', 'uploads');
if (fs.existsSync(uploadsDir)) {
  app.use('/uploads', express.static(uploadsDir));
}

// Health check
app.get('/api/health', async (req, res, next) => {
  try {
    await ensureReady();
    res.json({
      status: 'ok',
      service: 'Pekon Way Sindi Hanuan API',
      database: IS_POSTGRES ? 'supabase-postgres' : 'sqlite-local',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

// Ensure database schema & initial seed before handling API requests
app.use('/api', async (req, res, next) => {
  try {
    await ensureReady();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api/public', publicRoutes);
app.use('/api', adminRoutes);

// Serve built frontend locally (on Vercel, static files are served directly from frontend/dist)
if (!process.env.VERCEL) {
  const frontendDist = path.resolve(__dirname, '..', '..', 'frontend', 'dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
      }
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }
}

app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
});

if (require.main === module) {
  ensureReady()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server Pekon Way Sindi Hanuan berjalan di http://localhost:${PORT} (${IS_POSTGRES ? 'Supabase PostgreSQL' : 'SQLite Lokal'})`);
      });
    })
    .catch((err) => {
      console.error('Gagal menginisialisasi database:', err);
      process.exit(1);
    });
}

module.exports = app;
