const fs = require('node:fs');
const path = require('node:path');

const DEFAULTS_DIR = path.resolve(__dirname, '..', 'uploads', 'defaults');

function ensureDefaultAssets() {
  if (!fs.existsSync(DEFAULTS_DIR)) {
    fs.mkdirSync(DEFAULTS_DIR, { recursive: true });
  }

  const assets = {
    'logo-pekon.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <linearGradient id="shieldGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f766e"/>
      <stop offset="100%" stop-color="#0284c7"/>
    </linearGradient>
    <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
  </defs>
  <path d="M60 6 L108 22 V62 C108 90 86 108 60 115 C34 108 12 90 12 62 V22 Z" fill="url(#shieldGrad)" stroke="url(#goldGrad)" stroke-width="5"/>
  <path d="M60 16 L98 29 V61 C98 83 80 98 60 104 C40 98 22 83 22 61 V29 Z" fill="none" stroke="#ffffff" stroke-opacity="0.28" stroke-width="2"/>
  <polygon points="60,24 63.8,35 75,35 66,41.6 69.5,52.5 60,45.8 50.5,52.5 54,41.6 45,35 56.2,35" fill="url(#goldGrad)"/>
  <path d="M26 70 Q43 56 60 68 T94 66 L94 82 Q76 94 60 98 Q44 94 26 82 Z" fill="#0d9488" opacity="0.85"/>
  <path d="M26 78 Q45 70 60 77 T94 75" fill="none" stroke="#e0f2fe" stroke-width="3" stroke-linecap="round"/>
  <path d="M30 86 Q47 79 60 85 T90 83" fill="none" stroke="#bae6fd" stroke-width="2.5" stroke-linecap="round"/>
  <text x="60" y="64" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="bold" fill="#fef3c7" letter-spacing="0.8">PESISIR BARAT</text>
</svg>`,

    'banner-pekon.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#064e3b"/>
      <stop offset="50%" stop-color="#0f766e"/>
      <stop offset="100%" stop-color="#0369a1"/>
    </linearGradient>
    <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fde68a"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="500" fill="url(#sky)"/>
  <circle cx="950" cy="120" r="68" fill="url(#sun)" opacity="0.85"/>
  <path d="M0 340 Q220 230 480 310 T960 270 T1200 320 L1200 500 L0 500 Z" fill="#0d9488" opacity="0.45"/>
  <path d="M0 385 Q280 300 560 365 T1200 350 L1200 500 L0 500 Z" fill="#065f46" opacity="0.7"/>
  <path d="M0 430 Q300 390 650 435 T1200 415 L1200 500 L0 500 Z" fill="#0284c7" opacity="0.5"/>
  <circle cx="180" cy="95" r="4" fill="#ffffff" opacity="0.35"/>
  <circle cx="240" cy="145" r="2.5" fill="#ffffff" opacity="0.35"/>
  <circle cx="420" cy="80" r="3" fill="#ffffff" opacity="0.25"/>
</svg>`,

    'news-blt.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
  <defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f766e"/><stop offset="100%" stop-color="#0ea5e9"/></linearGradient></defs>
  <rect width="800" height="450" fill="url(#g1)"/>
  <circle cx="670" cy="100" r="110" fill="#ffffff" opacity="0.08"/>
  <circle cx="140" cy="370" r="140" fill="#ffffff" opacity="0.08"/>
  <rect x="65" y="130" width="670" height="190" rx="22" fill="#ffffff" fill-opacity="0.14" stroke="#ffffff" stroke-opacity="0.3"/>
  <text x="400" y="210" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="bold" fill="#ffffff">BALAI PEKON WAY SINDI HANUAN</text>
  <text x="400" y="255" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" fill="#e0f2fe">Penyaluran Bantuan &amp; Pelayanan Warga</text>
</svg>`,

    'news-musyawarah.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
  <defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e3a8a"/><stop offset="100%" stop-color="#0f766e"/></linearGradient></defs>
  <rect width="800" height="450" fill="url(#g2)"/>
  <rect x="70" y="120" width="660" height="210" rx="24" fill="#ffffff" fill-opacity="0.12" stroke="#fbbf24" stroke-opacity="0.45"/>
  <text x="400" y="210" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="bold" fill="#fef3c7">MUSYAWARAH PERENCANAAN PEKON</text>
  <text x="400" y="255" text-anchor="middle" font-family="Arial, sans-serif" font-size="19" fill="#e2e8f0">Transparansi Pembangunan &amp; APBP Way Sindi Hanuan</text>
</svg>`,

    'news-wisata.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
  <defs><linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#047857"/><stop offset="100%" stop-color="#0284c7"/></linearGradient></defs>
  <rect width="800" height="450" fill="url(#g3)"/>
  <path d="M0 320 Q200 220 420 310 T800 280 L800 450 L0 450 Z" fill="#064e3b" opacity="0.5"/>
  <text x="400" y="205" text-anchor="middle" font-family="Arial, sans-serif" font-size="32" font-weight="bold" fill="#ffffff">PESONA WISATA &amp; ALAM</text>
  <text x="400" y="250" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" fill="#d1fae5">Air Terjun Way Detum • Goa Matu • Sungai Way Hanuan</text>
</svg>`,

    'avatar-peratin.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs><linearGradient id="av1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f766e"/><stop offset="100%" stop-color="#1e40af"/></linearGradient></defs>
  <rect width="240" height="240" rx="24" fill="url(#av1)"/>
  <circle cx="120" cy="88" r="40" fill="#fde68a"/>
  <path d="M48 220 C48 164 80 144 120 144 C160 144 192 164 192 220 Z" fill="#f8fafc"/>
  <path d="M96 144 L120 185 L144 144 Z" fill="#0f766e"/>
  <rect x="86" y="42" width="68" height="22" rx="6" fill="#1e293b"/>
</svg>`,

    'avatar-staff.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs><linearGradient id="av2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="100%" stop-color="#0d9488"/></linearGradient></defs>
  <rect width="240" height="240" rx="24" fill="url(#av2)"/>
  <circle cx="120" cy="88" r="38" fill="#fef3c7"/>
  <path d="M52 220 C52 166 82 146 120 146 C158 146 188 166 188 220 Z" fill="#ffffff"/>
  <path d="M100 146 L120 176 L140 146 Z" fill="#0369a1"/>
</svg>`,

    'umkm-sample.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
  <defs><linearGradient id="umkm" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#b45309"/><stop offset="100%" stop-color="#0f766e"/></linearGradient></defs>
  <rect width="600" height="400" fill="url(#umkm)"/>
  <rect x="50" y="70" width="500" height="260" rx="20" fill="#ffffff" fill-opacity="0.14"/>
  <text x="300" y="190" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" font-weight="bold" fill="#ffffff">PRODUK UMKM PEKON</text>
  <text x="300" y="232" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" fill="#fef3c7">Way Sindi Hanuan • Karya Penggawa</text>
</svg>`,
  };

  for (const [filename, content] of Object.entries(assets)) {
    const filePath = path.join(DEFAULTS_DIR, filename);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, content, 'utf8');
    }
  }
}

module.exports = { ensureDefaultAssets, DEFAULTS_DIR };
