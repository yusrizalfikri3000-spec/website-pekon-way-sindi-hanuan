import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Building2,
  ChevronDown,
  FileText,
  Globe,
  Home,
  Landmark,
  Mail,
  MapPin,
  Menu,
  Megaphone,
  Newspaper,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Users,
  X,
  BarChart3,
  Camera,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';

export default function Layout() {
  const { bootstrap, settings, loading } = useSite();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMobileSub, setOpenMobileSub] = useState(null);

  const modules = settings.modules_enabled || {};
  const announcements = bootstrap?.announcements || [];
  const albums = bootstrap?.recentAlbums || [];

  const navItems = [
    { label: 'Beranda', to: '/', icon: Home },
    {
      label: 'Profil Pekon',
      to: '/profil',
      icon: Landmark,
      children: [
        { label: 'Sejarah & Profil Pekon', to: '/profil' },
        { label: 'Visi & Misi', to: '/profil?tab=visi-misi' },
        { label: 'Status IDM', to: '/profil?tab=idm' },
        { label: 'SDGs Pekon', to: '/profil?tab=sdgs' },
      ],
    },
    {
      label: 'Pemerintahan',
      to: '/pemerintahan',
      icon: Building2,
      children: [
        { label: 'Pemerintah Pekon', to: '/pemerintahan' },
        { label: 'Struktur Organisasi (SOTK)', to: '/pemerintahan?tab=sotk' },
        { label: 'LHP (Lembaga Himpun Pemekonan)', to: '/pemerintahan?tab=lhp' },
        { label: 'Lembaga Masyarakat', to: '/lembaga' },
      ],
    },
    {
      label: 'Data Pekon',
      to: '/data-pekon',
      icon: BarChart3,
      children: [
        { label: 'Wilayah Administratif', to: '/data-pekon?tab=wilayah' },
        { label: 'Data Pendidikan', to: '/data-pekon?tab=pendidikan' },
        { label: 'Data Pekerjaan', to: '/data-pekon?tab=pekerjaan' },
        { label: 'Data Agama & Jenis Kelamin', to: '/data-pekon?tab=agama' },
        { label: 'Kelompok Umur', to: '/data-pekon?tab=umur' },
      ],
    },
    { label: 'Berita', to: '/berita', icon: Newspaper },
    {
      label: 'Transparansi',
      to: '/apbp',
      icon: FileText,
      children: [
        { label: 'Transparansi APBP', to: '/apbp' },
        { label: 'Produk Hukum Pekon', to: '/regulasi?tab=produk_hukum' },
        { label: 'Informasi Publik (PPID)', to: '/regulasi?tab=informasi_publik' },
      ],
    },
    {
      label: 'Layanan',
      to: '/layanan',
      icon: Users,
      children: [
        { label: 'Layanan Mandiri (Surat Online)', to: '/layanan?tab=surat' },
        { label: 'Lacak Status Surat', to: '/layanan?tab=lacak' },
        { label: 'Pengaduan & Aspirasi', to: '/layanan?tab=pengaduan' },
        { label: 'Buku Tamu Pekon', to: '/layanan?tab=tamu' },
      ],
    },
    {
      label: 'Jelajah',
      to: '/peta-wisata',
      icon: MapPin,
      children: [
        { label: 'Peta Wilayah & Pariwisata', to: '/peta-wisata' },
        { label: 'Lapak UMKM Pekon', to: '/lapak' },
        { label: 'Album Galeri', to: '/galeri' },
      ],
    },
  ];

  if (loading && !bootstrap) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <div className="w-12 h-12 rounded-full border-4 border-teal-600 border-t-transparent animate-spin" />
        <p className="text-sm font-medium text-slate-600">Memuat Sistem Informasi Pekon Way Sindi Hanuan...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Info Bar */}
      <div className="bg-slate-900 text-slate-200 text-xs py-2 px-4 no-print">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-teal-400" />
              Kec. {settings.kecamatan || 'Karya Penggawa'}, Kab. {settings.kabupaten || 'Pesisir Barat'}, Prov. {settings.provinsi || 'Lampung'}
            </span>
            {settings.email && (
              <a href={`mailto:${settings.email}`} className="hidden sm:inline-flex items-center gap-1.5 hover:text-white">
                <Mail className="w-3.5 h-3.5 text-teal-400" />
                {settings.email}
              </a>
            )}
            {settings.phone && (
              <span className="hidden md:inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-teal-400" />
                {settings.phone}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Link to="/layanan?tab=lacak" className="hover:text-teal-300 transition">
              Lacak Surat
            </Link>
            <span className="text-slate-600">|</span>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-teal-600 hover:bg-teal-500 text-white font-semibold transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Pekon
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header Brand & Nav */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm no-print">
        <div className="max-w-7xl mx-auto px-4 h-18 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <img
              src={settings.logo_url || '/uploads/defaults/logo-pekon.svg'}
              alt={`Logo ${settings.pekon_name || 'Pekon'}`}
              className="w-11 h-11 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="font-extrabold text-slate-900 text-sm sm:text-base leading-tight truncate">
                {settings.pekon_name || 'Pekon Way Sindi Hanuan'}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-500 truncate">
                Kec. {settings.kecamatan || 'Karya Penggawa'} • Kab. {settings.kabupaten || 'Pesisir Barat'}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <div key={item.label} className="relative group">
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-semibold transition ${
                      isActive
                        ? 'text-white bg-pekon-primary'
                        : 'text-slate-700 hover:text-pekon-primary hover:bg-slate-100'
                    }`
                  }
                >
                  <span>{item.label}</span>
                  {item.children && <ChevronDown className="w-3.5 h-3.5 opacity-70" />}
                </NavLink>

                {item.children && (
                  <div className="hidden group-hover:block absolute left-0 top-full pt-1.5 w-64 z-50">
                    <div className="bg-white rounded-xl shadow-2xl border border-slate-200 py-1.5 overflow-hidden">
                      {item.children.map((sub) => (
                        <Link
                          key={sub.label}
                          to={sub.to}
                          className="block px-4 py-2 text-sm text-slate-700 hover:bg-teal-50 hover:text-teal-700 font-medium transition"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
            aria-label="Buka Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 max-h-[75vh] overflow-y-auto">
            {navItems.map((item, idx) => (
              <div key={item.label} className="border-b border-slate-100 last:border-0 pb-1">
                <div className="flex items-center justify-between">
                  <Link
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 py-2 text-sm font-semibold text-slate-800"
                  >
                    {item.label}
                  </Link>
                  {item.children && (
                    <button
                      type="button"
                      onClick={() => setOpenMobileSub(openMobileSub === idx ? null : idx)}
                      className="p-2 text-slate-500"
                    >
                      <ChevronDown className={`w-4 h-4 transition-transform ${openMobileSub === idx ? 'rotate-180' : ''}`} />
                    </button>
                  )}
                </div>
                {item.children && openMobileSub === idx && (
                  <div className="pl-4 pb-2 space-y-1">
                    {item.children.map((sub) => (
                      <Link
                        key={sub.label}
                        to={sub.to}
                        onClick={() => setMobileOpen(false)}
                        className="block py-1.5 text-sm text-slate-600 hover:text-teal-700"
                      >
                        • {sub.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </header>

      {/* Sekilas Info Running Text */}
      {modules.show_ticker !== false && announcements.length > 0 && (
        <div className="relative z-10 bg-pekon-primary text-white text-xs sm:text-sm py-2 overflow-hidden border-b border-teal-800/30 no-print">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 bg-amber-500 text-slate-950 font-bold px-2.5 py-0.5 rounded text-xs shrink-0">
              <Megaphone className="w-3.5 h-3.5" />
              Sekilas Info
            </span>
            <div className="overflow-hidden flex-1">
              <div className="ticker-track gap-12">
                {[...announcements, ...announcements].map((ann, i) => (
                  <Link
                    key={`${ann.id}-${i}`}
                    to={ann.link_url || '/berita'}
                    className="whitespace-nowrap hover:underline inline-flex items-center gap-2"
                  >
                    <span className="font-bold text-amber-200">{ann.title}:</span>
                    <span>{ann.content}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 mt-14 pt-12 pb-6 no-print">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8 pb-10 border-b border-slate-800">
          {/* Column 1: Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={settings.logo_url || '/uploads/defaults/logo-pekon.svg'}
                alt="Logo Pekon"
                className="w-12 h-12 object-contain bg-white/10 rounded-xl p-1.5"
              />
              <div>
                <h3 className="font-bold text-white text-lg">{settings.pekon_name || 'Pekon Way Sindi Hanuan'}</h3>
                <p className="text-xs text-teal-400">
                  Kec. {settings.kecamatan} • Kab. {settings.kabupaten}
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              {settings.footer_text}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {settings.social_facebook && (
                <a href={settings.social_facebook} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-teal-600 text-xs font-medium text-white transition">
                  Facebook
                </a>
              )}
              {settings.social_instagram && (
                <a href={settings.social_instagram} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-teal-600 text-xs font-medium text-white transition">
                  Instagram
                </a>
              )}
              {settings.social_youtube && (
                <a href={settings.social_youtube} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-teal-600 text-xs font-medium text-white transition">
                  YouTube
                </a>
              )}
              {settings.whatsapp && (
                <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition">
                  WhatsApp Pekon
                </a>
              )}
            </div>
          </div>

          {/* Column 2: Hubungi Kami & Tautan Cepat */}
          <div className="space-y-4">
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <Globe className="w-5 h-5 text-teal-400" />
              Hubungi Kami
            </h3>
            <div className="text-sm text-slate-400 space-y-2">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-1" />
                <span>{settings.alamat_kantor}</span>
              </p>
              {settings.email && (
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>{settings.email}</span>
                </p>
              )}
              {settings.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>{settings.phone}</span>
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
              <Link to="/layanan" className="text-slate-300 hover:text-teal-400">→ Layanan Mandiri</Link>
              <Link to="/apbp" className="text-slate-300 hover:text-teal-400">→ Transparansi APBP</Link>
              <Link to="/lapak" className="text-slate-300 hover:text-teal-400 flex items-center gap-1"><ShoppingBag className="w-3 h-3" /> Lapak UMKM</Link>
              <Link to="/peta-wisata" className="text-slate-300 hover:text-teal-400">→ Peta & Wisata</Link>
            </div>
          </div>

          {/* Column 3: Album Galeri */}
          <div className="space-y-4">
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <Camera className="w-5 h-5 text-teal-400" />
              Album Galeri Terbaru
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {albums.slice(0, 4).map((album) => (
                <Link
                  key={album.id}
                  to="/galeri"
                  className="group relative rounded-lg overflow-hidden border border-slate-700 aspect-video bg-slate-800"
                >
                  <img
                    src={album.cover_url || '/uploads/defaults/news-wisata.svg'}
                    alt={album.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-2">
                    <span className="text-[11px] font-medium text-white line-clamp-1">{album.title}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>{settings.copyright_text}</p>
          <p>Kode Wilayah: {settings.kode_pekon || '18.13.02.2007'} • Kode Pos: {settings.kode_pos || '34878'}</p>
        </div>
      </footer>
    </div>
  );
}
