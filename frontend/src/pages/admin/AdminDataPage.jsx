import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ExternalLink, MapPin, Plus, RefreshCw, Save, Settings, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { StatusToast } from '../../components/AdminHelpers';

const STAT_TABS = [
  { id: 'pendidikan', label: 'Pendidikan' },
  { id: 'pekerjaan', label: 'Pekerjaan' },
  { id: 'agama', label: 'Agama' },
  { id: 'jenis_kelamin', label: 'Jenis Kelamin' },
  { id: 'umur', label: 'Kelompok Umur' },
  { id: 'warga_negara', label: 'Warga Negara' },
];

export default function AdminDataPage() {
  const { settings, refreshSite } = useSite();
  const [activeTab, setActiveTab] = useState('wilayah');
  const [hamlets, setHamlets] = useState([]);
  const [stats, setStats] = useState([]);
  const [pageCfg, setPageCfg] = useState({
    data_pekon_title: 'Data Kependudukan & Wilayah',
    data_pekon_subtitle: '',
    hamlet_title: 'Pemangku',
  });
  const [toast, setToast] = useState({ message: '', error: '' });
  const [saving, setSaving] = useState(false);

  const [newHam, setNewHam] = useState({ name: '', head_name: '', rt_count: 2, kk_count: 80, male_count: 120, female_count: 120, area_ha: 200, description: '' });
  const [newStat, setNewStat] = useState({ label: '', male_count: 0, female_count: 0 });

  const loadData = async () => {
    const [h, s, cfg] = await Promise.all([
      apiRequest('/api/admin/hamlets'),
      apiRequest('/api/admin/population-stats'),
      apiRequest('/api/admin/settings'),
    ]);
    setHamlets(h.items || []);
    setStats(s.items || []);
    const st = cfg.settings || {};
    setPageCfg({
      data_pekon_title: st.data_pekon_title || 'Data Kependudukan & Wilayah',
      data_pekon_subtitle: st.data_pekon_subtitle || '',
      hamlet_title: st.hamlet_title || 'Pemangku',
    });
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const totalMale = hamlets.reduce((a, h) => a + (Number(h.male_count) || 0), 0);
  const totalFemale = hamlets.reduce((a, h) => a + (Number(h.female_count) || 0), 0);
  const totalKk = hamlets.reduce((a, h) => a + (Number(h.kk_count) || 0), 0);

  const updateHamField = (id, field, val) => {
    setHamlets((prev) => prev.map((h) => (h.id === id ? { ...h, [field]: val } : h)));
  };

  const saveAllHamlets = async () => {
    setSaving(true);
    try {
      const res = await apiRequest('/api/admin/hamlets/bulk', {
        method: 'PUT',
        body: JSON.stringify({ items: hamlets }),
      });
      if (!Array.isArray(res.items)) {
        throw new Error('Server belum memperbarui endpoint penyimpanan massal. Pastikan server backend sudah di-restart.');
      }
      setHamlets(res.items);
      await refreshSite();
      setToast({ message: res.message || 'Semua data wilayah berhasil disimpan ke database.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    } finally {
      setSaving(false);
    }
  };

  const addHamlet = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/hamlets', {
        method: 'POST',
        body: JSON.stringify({ ...newHam, sort_order: hamlets.length + 1 }),
      });
      setNewHam({ name: '', head_name: '', rt_count: 2, kk_count: 80, male_count: 120, female_count: 120, area_ha: 200, description: '' });
      await loadData();
      await refreshSite();
      setToast({ message: 'Wilayah baru ditambahkan.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  const deleteHamlet = async (id) => {
    if (!confirm('Hapus data pemangku ini?')) return;
    await apiRequest(`/api/admin/hamlets/${id}`, { method: 'DELETE' });
    await loadData();
    await refreshSite();
    setToast({ message: 'Data pemangku dihapus.', error: '' });
  };

  const currentStats = stats.filter((s) => s.category === activeTab);

  const updateStatField = (id, field, val) => {
    setStats((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: val } : s)));
  };

  const saveCategoryStats = async () => {
    setSaving(true);
    try {
      const res = await apiRequest('/api/admin/population-stats/bulk', {
        method: 'PUT',
        body: JSON.stringify({ items: currentStats }),
      });
      if (!Array.isArray(res.items)) {
        throw new Error('Server backend belum diperbarui. Silakan restart server.');
      }
      setStats(res.items);
      setToast({ message: 'Perubahan data statistik berhasil disimpan ke database.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    } finally {
      setSaving(false);
    }
  };

  const syncGenderFromHamlets = async () => {
    setSaving(true);
    try {
      const res = await apiRequest('/api/admin/population-stats/sync-gender', { method: 'POST' });
      setStats(res.items || []);
      setToast({ message: res.message, error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    } finally {
      setSaving(false);
    }
  };

  const addStatRow = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/population-stats', {
        method: 'POST',
        body: JSON.stringify({
          category: activeTab,
          label: newStat.label,
          male_count: Number(newStat.male_count) || 0,
          female_count: Number(newStat.female_count) || 0,
          sort_order: currentStats.length + 1,
        }),
      });
      setNewStat({ label: '', male_count: 0, female_count: 0 });
      await loadData();
      setToast({ message: 'Baris statistik baru ditambahkan.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  const deleteStat = async (id) => {
    await apiRequest(`/api/admin/population-stats/${id}`, { method: 'DELETE' });
    await loadData();
  };

  const savePageConfig = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ settings: pageCfg, category: 'data_pekon' }),
      });
      await refreshSite();
      setToast({ message: 'Pengaturan tampilan halaman Data Pekon berhasil disimpan.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Pengaturan & Data Pekon</h1>
          <p className="text-sm text-slate-500">
            Ubah langsung data Wilayah ({settings.hamlet_title || 'Pemangku'}), Penduduk, Pendidikan, Pekerjaan, Agama, Umur, serta judul halaman Data Pekon
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start">
          <Link
            to="/admin/penduduk"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
          >
            <Users className="w-4 h-4" /> Input Data Penduduk
          </Link>
          <a
            href="/data-pekon"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-teal-600 text-xs font-bold text-slate-800"
          >
            <ExternalLink className="w-4 h-4 text-teal-700" /> Lihat Halaman Data Pekon
          </a>
        </div>
      </div>

      {/* Live Ringkasan Otomatis */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Total Penduduk (Otomatis)</div>
          <div className="text-xl font-extrabold text-slate-900">{(totalMale + totalFemale).toLocaleString('id-ID')} Jiwa</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Laki-Laki</div>
          <div className="text-xl font-extrabold text-sky-700">{totalMale.toLocaleString('id-ID')} Jiwa</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Perempuan</div>
          <div className="text-xl font-extrabold text-rose-600">{totalFemale.toLocaleString('id-ID')} Jiwa</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Jumlah KK / {pageCfg.hamlet_title}</div>
          <div className="text-xl font-extrabold text-teal-700">{totalKk.toLocaleString('id-ID')} KK / {hamlets.length}</div>
        </div>
      </div>

      <StatusToast message={toast.message} error={toast.error} onClose={() => setToast({ message: '', error: '' })} />

      {/* Tabs mirroring DataPekonPage + Pengaturan Tampilan */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('wilayah')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            activeTab === 'wilayah' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" /> Wilayah ({pageCfg.hamlet_title})
        </button>
        {STAT_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
              activeTab === t.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setActiveTab('pengaturan')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            activeTab === 'pengaturan' ? 'bg-teal-700 text-white' : 'bg-white border border-slate-200 text-teal-800'
          }`}
        >
          <Settings className="w-3.5 h-3.5" /> Pengaturan Halaman Data Pekon
        </button>
      </div>

      {/* TAB: WILAYAH (INLINE EDIT TABLE + ADD NEW) */}
      {activeTab === 'wilayah' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-slate-900 text-base">Edit Langsung Data {pageCfg.hamlet_title}</h2>
                <p className="text-xs text-slate-500">Ubah angka langsung di tabel lalu klik Simpan Semua Perubahan</p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={saveAllHamlets}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
              >
                <Save className="w-4 h-4" /> Simpan Semua Perubahan
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 uppercase">
                  <tr>
                    <th className="px-3 py-2.5">Nama {pageCfg.hamlet_title} & Keterangan</th>
                    <th className="px-3 py-2.5">Kepala {pageCfg.hamlet_title}</th>
                    <th className="px-2 py-2.5 w-16">RT</th>
                    <th className="px-2 py-2.5 w-20">KK</th>
                    <th className="px-2 py-2.5 w-20">Laki</th>
                    <th className="px-2 py-2.5 w-20">Perempuan</th>
                    <th className="px-2 py-2.5 w-20">Luas (Ha)</th>
                    <th className="px-2 py-2.5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hamlets.map((h) => (
                    <tr key={h.id}>
                      <td className="px-3 py-2.5 space-y-1 min-w-[220px]">
                        <input
                          type="text"
                          value={h.name}
                          onChange={(e) => updateHamField(h.id, 'name', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-slate-900"
                        />
                        <input
                          type="text"
                          value={h.description || ''}
                          onChange={(e) => updateHamField(h.id, 'description', e.target.value)}
                          placeholder="Deskripsi singkat..."
                          className="w-full px-2.5 py-1 rounded-lg border border-slate-100 text-[11px] text-slate-500"
                        />
                      </td>
                      <td className="px-3 py-2.5 min-w-[140px]">
                        <input
                          type="text"
                          value={h.head_name}
                          onChange={(e) => updateHamField(h.id, 'head_name', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                        />
                      </td>
                      <td className="px-2 py-2.5">
                        <input type="number" value={h.rt_count} onChange={(e) => updateHamField(h.id, 'rt_count', Number(e.target.value))} className="w-16 px-2 py-1.5 rounded-lg border border-slate-200 text-right" />
                      </td>
                      <td className="px-2 py-2.5">
                        <input type="number" value={h.kk_count} onChange={(e) => updateHamField(h.id, 'kk_count', Number(e.target.value))} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-right" />
                      </td>
                      <td className="px-2 py-2.5">
                        <input type="number" value={h.male_count} onChange={(e) => updateHamField(h.id, 'male_count', Number(e.target.value))} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-right" />
                      </td>
                      <td className="px-2 py-2.5">
                        <input type="number" value={h.female_count} onChange={(e) => updateHamField(h.id, 'female_count', Number(e.target.value))} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-right" />
                      </td>
                      <td className="px-2 py-2.5">
                        <input type="number" step="0.1" value={h.area_ha} onChange={(e) => updateHamField(h.id, 'area_ha', Number(e.target.value))} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-right" />
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <button type="button" onClick={() => deleteHamlet(h.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form onSubmit={addHamlet} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-teal-700" /> Tambah {pageCfg.hamlet_title} Baru
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input type="text" required placeholder={`Nama ${pageCfg.hamlet_title} *`} value={newHam.name} onChange={(e) => setNewHam({ ...newHam, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input type="text" required placeholder={`Kepala ${pageCfg.hamlet_title} *`} value={newHam.head_name} onChange={(e) => setNewHam({ ...newHam, head_name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input type="number" placeholder="Jml RT" value={newHam.rt_count} onChange={(e) => setNewHam({ ...newHam, rt_count: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input type="number" placeholder="Jml KK" value={newHam.kk_count} onChange={(e) => setNewHam({ ...newHam, kk_count: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input type="number" placeholder="Laki-Laki" value={newHam.male_count} onChange={(e) => setNewHam({ ...newHam, male_count: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input type="number" placeholder="Perempuan" value={newHam.female_count} onChange={(e) => setNewHam({ ...newHam, female_count: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input type="number" step="0.1" placeholder="Luas (Ha)" value={newHam.area_ha} onChange={(e) => setNewHam({ ...newHam, area_ha: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">
                + Tambah Wilayah
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TABS: STATISTIK PENDIDIKAN, PEKERJAAN, AGAMA, JENIS KELAMIN, UMUR, WARGA NEGARA */}
      {STAT_TABS.some((t) => t.id === activeTab) && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-slate-900 text-base">
                  Data Statistik: {STAT_TABS.find((t) => t.id === activeTab)?.label}
                </h2>
                <p className="text-xs text-slate-500">Edit langsung angka Laki-Laki dan Perempuan di tabel, lalu klik Simpan</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeTab === 'jenis_kelamin' && (
                  <button
                    type="button"
                    onClick={syncGenderFromHamlets}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Sinkronkan dari Data {pageCfg.hamlet_title}
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveCategoryStats}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
                >
                  <Save className="w-4 h-4" /> Simpan Perubahan
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Kelompok / Label</th>
                    <th className="px-3 py-2.5 w-32">Laki-Laki</th>
                    <th className="px-3 py-2.5 w-32">Perempuan</th>
                    <th className="px-3 py-2.5 w-28 text-right">Total</th>
                    <th className="px-3 py-2.5 w-16 text-center">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {currentStats.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-2.5">
                        <input
                          type="text"
                          value={row.label}
                          onChange={(e) => updateStatField(row.id, 'label', e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-900"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          value={row.male_count}
                          onChange={(e) => updateStatField(row.id, 'male_count', Number(e.target.value))}
                          className="w-28 px-3 py-1.5 rounded-lg border border-slate-200 text-right"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          value={row.female_count}
                          onChange={(e) => updateStatField(row.id, 'female_count', Number(e.target.value))}
                          className="w-28 px-3 py-1.5 rounded-lg border border-slate-200 text-right"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-teal-700">
                        {((Number(row.male_count) || 0) + (Number(row.female_count) || 0)).toLocaleString('id-ID')}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button type="button" onClick={() => deleteStat(row.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form onSubmit={addStatRow} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-teal-700" /> Tambah Kelompok Baru di {STAT_TABS.find((t) => t.id === activeTab)?.label}
            </h3>
            <div className="grid sm:grid-cols-4 gap-3">
              <input type="text" required placeholder="Nama Kelompok / Label *" value={newStat.label} onChange={(e) => setNewStat({ ...newStat, label: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input type="number" placeholder="Laki-Laki" value={newStat.male_count} onChange={(e) => setNewStat({ ...newStat, male_count: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <div className="flex gap-2">
                <input type="number" placeholder="Perempuan" value={newStat.female_count} onChange={(e) => setNewStat({ ...newStat, female_count: Number(e.target.value) })} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shrink-0">Tambah</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* TAB: PENGATURAN TAMPILAN HALAMAN DATA PEKON */}
      {activeTab === 'pengaturan' && (
        <form onSubmit={savePageConfig} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 max-w-2xl">
          <h2 className="text-lg font-extrabold text-slate-900">Pengaturan Judul & Sebutan di Halaman Data Pekon</h2>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Judul Halaman Data Pekon</label>
            <input
              type="text"
              value={pageCfg.data_pekon_title}
              onChange={(e) => setPageCfg({ ...pageCfg, data_pekon_title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Subjudul / Deskripsi Halaman</label>
            <textarea
              rows={2}
              value={pageCfg.data_pekon_subtitle}
              onChange={(e) => setPageCfg({ ...pageCfg, data_pekon_subtitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Sebutan Wilayah (Pemangku / Dusun / RW)</label>
            <input
              type="text"
              value={pageCfg.hamlet_title}
              onChange={(e) => setPageCfg({ ...pageCfg, hamlet_title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-bold">
            <Save className="w-4 h-4" /> Simpan Pengaturan Data Pekon
          </button>
        </form>
      )}
    </div>
  );
}
