import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BarChart3, MapPin, Settings, Users } from 'lucide-react';
import { apiRequest, getToken } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { DonutChart, HorizontalBarList } from '../../components/Charts';

export default function DataPekonPage() {
  const { settings } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'wilayah';
  const [data, setData] = useState({ summary: {}, hamlets: [], stats: {} });
  const isAdminLoggedIn = Boolean(getToken());

  useEffect(() => {
    apiRequest('/api/public/data').then(setData).catch(() => {});
  }, []);

  const tabs = [
    { id: 'wilayah', label: `Wilayah (${settings.hamlet_title || 'Pemangku'})` },
    { id: 'pendidikan', label: 'Pendidikan' },
    { id: 'pekerjaan', label: 'Pekerjaan' },
    { id: 'agama', label: 'Agama' },
    { id: 'jenis_kelamin', label: 'Jenis Kelamin' },
    { id: 'umur', label: 'Kelompok Umur' },
    { id: 'warga_negara', label: 'Warga Negara' },
  ];

  const currentStats = data.stats?.[activeTab] || [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-teal-800 to-cyan-800 rounded-3xl p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-200">Statistik & Demografi</span>
          <h1 className="text-3xl font-extrabold mt-1">{settings.data_pekon_title || 'Data Kependudukan & Wilayah'}</h1>
          <p className="text-sm text-teal-100 mt-1">
            {settings.data_pekon_subtitle || `${settings.pekon_name} — Terbuka dan dapat diperbarui melalui Admin Pekon`}
          </p>
        </div>
        {isAdminLoggedIn && (
          <Link
            to="/admin/data"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-bold shadow hover:bg-teal-50 self-start shrink-0"
          >
            <Settings className="w-4 h-4 text-teal-700" /> Kelola Data di Admin
          </Link>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Total Penduduk</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{(data.summary.total_population || 0).toLocaleString('id-ID')} Jiwa</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Laki-Laki</div>
          <div className="text-2xl font-extrabold text-sky-700 mt-1">{(data.summary.total_male || 0).toLocaleString('id-ID')} Jiwa</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Perempuan</div>
          <div className="text-2xl font-extrabold text-rose-600 mt-1">{(data.summary.total_female || 0).toLocaleString('id-ID')} Jiwa</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Jumlah KK / {settings.hamlet_title}</div>
          <div className="text-2xl font-extrabold text-pekon-primary mt-1">
            {data.summary.total_kk || 0} KK / {data.summary.total_hamlets || 0}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSearchParams({ tab: t.id })}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
              activeTab === t.id ? 'bg-pekon-primary text-white shadow' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'wilayah' ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-200 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-pekon-primary" />
            <h2 className="text-lg font-extrabold text-slate-900">Data Wilayah Administratif ({settings.hamlet_title || 'Pemangku'})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Nama {settings.hamlet_title || 'Pemangku'}</th>
                  <th className="px-5 py-3">Kepala {settings.hamlet_title || 'Pemangku'}</th>
                  <th className="px-5 py-3 text-right">RT</th>
                  <th className="px-5 py-3 text-right">KK</th>
                  <th className="px-5 py-3 text-right">Laki-Laki</th>
                  <th className="px-5 py-3 text-right">Perempuan</th>
                  <th className="px-5 py-3 text-right">Total Jiwa</th>
                  <th className="px-5 py-3 text-right">Luas (Ha)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.hamlets.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      {h.name}
                      {h.description && <div className="text-xs font-normal text-slate-500 mt-0.5">{h.description}</div>}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{h.head_name}</td>
                    <td className="px-5 py-3.5 text-right">{h.rt_count}</td>
                    <td className="px-5 py-3.5 text-right">{h.kk_count}</td>
                    <td className="px-5 py-3.5 text-right">{h.male_count}</td>
                    <td className="px-5 py-3.5 text-right">{h.female_count}</td>
                    <td className="px-5 py-3.5 text-right font-bold text-pekon-primary">{h.male_count + h.female_count}</td>
                    <td className="px-5 py-3.5 text-right">{h.area_ha}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-pekon-primary" />
              Proporsi Grafik
            </h3>
            <DonutChart
              items={currentStats.map((s) => ({ label: s.label, value: s.total_count }))}
            />
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
            <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-pekon-primary" />
              Rincian Data Penduduk
            </h3>
            <HorizontalBarList
              items={currentStats.map((s) => ({ label: s.label, value: s.total_count }))}
            />
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-sm text-left border-t border-slate-200">
                <thead className="bg-slate-50 text-xs text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Kelompok / Kategori</th>
                    <th className="px-4 py-2.5 text-right">Laki-Laki</th>
                    <th className="px-4 py-2.5 text-right">Perempuan</th>
                    <th className="px-4 py-2.5 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {currentStats.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-2.5 font-medium text-slate-800">{row.label}</td>
                      <td className="px-4 py-2.5 text-right">{row.male_count}</td>
                      <td className="px-4 py-2.5 text-right">{row.female_count}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-slate-900">{row.total_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
