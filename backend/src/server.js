const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('node:path');
const fs = require('node:fs');

const { seedDatabase } = require('./seed');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

seedDatabase();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads (including default SVG logos & banners)
const uploadsDir = path.resolve(__dirname, '..', 'uploads');
app.use('/uploads', express.static(uploadsDir));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Pekon Way Sindi Hanuan API', timestamp: new Date().toISOString() });
});

app.use('/api/public', publicRoutes);
app.use('/api', adminRoutes);

// Serve built frontend in production / single-port mode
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

app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
});

app.listen(PORT, () => {
  console.log(`Server Pekon Way Sindi Hanuan berjalan di http://localhost:${PORT}`);
});
