import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  Camera,
  Compass,
  ExternalLink,
  FileCheck2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Settings,
  Shield,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { apiRequest, setToken } from '../../lib/api';
import { useSite } from '../../context/SiteContext';

export default function AdminLayout() {
  const { settings } = useSite();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    apiRequest('/api/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {
        setToken('');
        navigate('/admin/login');
      })
      .finally(() => setChecking(false));
  }, [navigate]);

  const handleLogout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setToken('');
    navigate('/admin/login');
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="text-sm font-semibold text-slate-600">Memeriksa sesi admin...</div>
      </div>
    );
  }

  const menu = [
    { label: 'Ringkasan Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Pengaturan Website Pekon', to: '/admin/pengaturan', icon: Settings },
    { label: 'Berita & Sekilas Info', to: '/admin/berita', icon: Newspaper },
    { label: 'Aparatur & Lembaga', to: '/admin/pemerintahan', icon: Building2 },
    { label: 'Data Penduduk (Master)', to: '/admin/penduduk', icon: Users },
    { label: 'Kelola Data Pekon', to: '/admin/data', icon: BarChart3 },
    { label: 'Transparansi APBP', to: '/admin/apbp', icon: Wallet },
    { label: 'Regulasi & PPID', to: '/admin/regulasi', icon: FileText },
    { label: 'Peta, Wisata & Lapak UMKM', to: '/admin/potensi', icon: Compass },
    { label: 'Album Galeri Foto', to: '/admin/galeri', icon: Camera },
    { label: 'Layanan Surat, Aduan & Polling', to: '/admin/layanan', icon: FileCheck2 },
    { label: 'Akun & Keamanan Admin', to: '/admin/akun', icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-slate-950/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-slate-900 text-slate-200 flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={settings.logo_url || '/uploads/defaults/logo-pekon.svg'}
              alt="Logo"
              className="w-10 h-10 object-contain bg-white/10 rounded-xl p-1 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-extrabold text-white text-sm truncate">Admin CMS Pekon</div>
              <div className="text-[11px] text-teal-400 truncate">{settings.pekon_name}</div>
            </div>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {menu.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                    isActive ? 'bg-teal-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            to="/"
            target="_blank"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Lihat Website Publik
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white text-xs font-bold transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Keluar ({user?.username})
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="font-bold text-slate-800 text-sm sm:text-base">
              Sistem Pengelolaan Website {settings.pekon_name}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-900">{user?.full_name}</div>
              <div className="text-[11px] text-teal-700 font-semibold uppercase">{user?.role}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-teal-700 text-white font-bold text-sm flex items-center justify-center">
              {user?.full_name?.[0] || 'A'}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet context={{ user, setUser }} />
        </main>
      </div>
    </div>
  );
}
