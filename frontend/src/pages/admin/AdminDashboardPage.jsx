import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileCheck2,
  MessageSquareWarning,
  Newspaper,
  Settings,
  Users,
  Wallet,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { apiRequest, formatDateId, formatRupiah } from '../../lib/api';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest('/api/admin/dashboard').then(setData).catch(() => {});
  }, []);

  if (!data) {
    return <div className="text-sm text-slate-500">Memuat ringkasan dashboard...</div>;
  }

  const c = data.counts || {};
  const pend = data.apbp?.totals?.find((t) => t.type === 'pendapatan') || { budget: 0, realized: 0 };
  const bel = data.apbp?.totals?.find((t) => t.type === 'belanja') || { budget: 0, realized: 0 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Dashboard Admin Pekon</h1>
          <p className="text-sm text-slate-500">Kelola seluruh informasi, layanan warga, anggaran, dan tampilan website pekon</p>
        </div>
        <Link
          to="/admin/pengaturan"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-sm self-start"
        >
          <Settings className="w-4 h-4" /> Buka Pengaturan Lengkap Pekon
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Permohonan Surat Aktif</span>
            <FileCheck2 className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{c.pending_letters}</div>
          <Link to="/admin/layanan" className="text-xs text-teal-700 font-bold inline-flex items-center gap-1 hover:underline">
            Proses Surat <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Pengaduan Terbuka</span>
            <MessageSquareWarning className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{c.open_complaints}</div>
          <Link to="/admin/layanan" className="text-xs text-amber-700 font-bold inline-flex items-center gap-1 hover:underline">
            Tindak Lanjuti <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Total Penduduk ({c.hamlets} Pemangku)</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{(c.population || 0).toLocaleString('id-ID')}</div>
          <div className="text-xs text-slate-400">{c.kk || 0} Kepala Keluarga</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Berita & Konten</span>
            <Newspaper className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{c.articles} Artikel</div>
          <div className="text-xs text-slate-400">{c.officials} Aparatur • {c.lapak} Produk UMKM</div>
        </div>
      </div>

      {/* APBP Quick Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase text-teal-700 flex items-center gap-1.5">
            <Wallet className="w-4 h-4" /> Ringkasan APBP Tahun {data.apbp?.fiscal_year}
          </div>
          <div className="text-sm text-slate-600">
            Pendapatan: <b className="text-slate-900">{formatRupiah(pend.budget)}</b> (Realisasi {formatRupiah(pend.realized)}) •
            Belanja: <b className="text-slate-900"> {formatRupiah(bel.budget)}</b> (Realisasi {formatRupiah(bel.realized)})
          </div>
        </div>
        <Link to="/admin/apbp" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shrink-0">
          Kelola APBP
        </Link>
      </div>

      {/* Recent Tables */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900">Permohonan Surat Terbaru</h3>
            <Link to="/admin/layanan" className="text-xs font-bold text-teal-700 hover:underline">Kelola Semua</Link>
          </div>
          <div className="space-y-2.5">
            {data.latestRequests?.map((r) => (
              <div key={r.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-slate-900">{r.applicant_name} — {r.letter_name}</div>
                  <div className="text-slate-500">{r.ticket_code} • {formatDateId(r.created_at)}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white border font-bold uppercase text-[11px]">{r.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900">Pengaduan Warga Terbaru</h3>
            <Link to="/admin/layanan" className="text-xs font-bold text-teal-700 hover:underline">Tanggapi</Link>
          </div>
          <div className="space-y-2.5">
            {data.latestComplaints?.map((comp) => (
              <div key={comp.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-slate-900">{comp.subject}</div>
                  <div className="text-slate-500">{comp.reporter_name} • {comp.location || 'Umum'}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white border font-bold uppercase text-[11px]">{comp.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Navigation */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Link to="/admin/pengaturan" className="bg-white hover:border-teal-500 rounded-2xl border border-slate-200 p-4 flex items-center gap-3 transition">
          <Settings className="w-8 h-8 text-teal-700 shrink-0" />
          <div>
            <div className="font-bold text-sm text-slate-900">Ubah Info & Logo Pekon</div>
            <div className="text-xs text-slate-500">Nama, alamat, visi misi, warna, sambutan</div>
          </div>
        </Link>
        <Link to="/admin/berita" className="bg-white hover:border-teal-500 rounded-2xl border border-slate-200 p-4 flex items-center gap-3 transition">
          <Newspaper className="w-8 h-8 text-sky-700 shrink-0" />
          <div>
            <div className="font-bold text-sm text-slate-900">Tulis Berita & Sekilas Info</div>
            <div className="text-xs text-slate-500">Publikasi berita, slider & running text</div>
          </div>
        </Link>
        <Link to="/admin/potensi" className="bg-white hover:border-teal-500 rounded-2xl border border-slate-200 p-4 flex items-center gap-3 transition">
          <MapPin className="w-8 h-8 text-amber-600 shrink-0" />
          <div>
            <div className="font-bold text-sm text-slate-900">Kelola Wisata & UMKM</div>
            <div className="text-xs text-slate-500">Peta lokasi, wisata pekon & lapak warga</div>
          </div>
        </Link>
      </div>
    </div>
  );
}
