import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  Edit2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { StatusToast } from '../../components/AdminHelpers';

const EDUCATION_OPTIONS = [
  'Belum / Tidak Sekolah',
  'Tamat SD / Sederajat',
  'SLTP / Sederajat',
  'SLTA / Sederajat',
  'Diploma / Sarjana (D1-S2)',
];

const OCCUPATION_OPTIONS = [
  'Petani / Pekebun',
  'Nelayan / Perikanan',
  'Wiraswasta / Pedagang',
  'Pelajar / Mahasiswa',
  'Mengurus Rumah Tangga',
  'ASN / TNI / Polri / Perangkat',
  'Belum / Tidak Bekerja',
];

const RELIGION_OPTIONS = [
  'Islam',
  'Kristen Protestan',
  'Katolik',
  'Hindu / Buddha',
  'Konghucu',
];

function calcAge(birthDate) {
  if (!birthDate) return '-';
  const d = new Date(birthDate);
  if (Number.isNaN(d.getTime())) return '-';
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return Math.max(0, age);
}

export default function AdminPendudukPage() {
  const { settings, refreshSite } = useSite();
  const [residents, setResidents] = useState([]);
  const [summary, setSummary] = useState({ total_aktif: 0, total_male: 0, total_female: 0, total_kk: 0 });
  const [hamlets, setHamlets] = useState([]);
  const [q, setQ] = useState('');
  const [filterHamlet, setFilterHamlet] = useState('');
  const [filterGender, setFilterGender] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ message: '', error: '' });

  const emptyForm = {
    id: null,
    nik: '',
    kk_number: '',
    full_name: '',
    hamlet_id: '',
    rt: '01',
    gender: 'Laki-Laki',
    birth_place: 'Pesisir Barat',
    birth_date: '1990-01-01',
    religion: 'Islam',
    education: 'SLTA / Sederajat',
    occupation: 'Petani / Pekebun',
    citizenship: 'Warga Negara Indonesia (WNI)',
    marital_status: 'Kawin',
    family_role: 'Kepala Keluarga',
    phone: '',
    status: 'aktif',
  };
  const [form, setForm] = useState(emptyForm);

  const loadData = async () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (filterHamlet) params.set('hamlet_id', filterHamlet);
    if (filterGender) params.set('gender', filterGender);

    const [resData, hamData] = await Promise.all([
      apiRequest(`/api/admin/residents?${params.toString()}`),
      apiRequest('/api/admin/hamlets'),
    ]);
    setResidents(resData.items || []);
    setSummary(resData.summary || { total_aktif: 0, total_male: 0, total_female: 0, total_kk: 0 });
    const hList = hamData.items || [];
    setHamlets(hList);
    if (hList[0] && !form.hamlet_id) {
      setForm((prev) => ({ ...prev, hamlet_id: String(hList[0].id) }));
    }
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, [q, filterHamlet, filterGender]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setToast({ message: '', error: '' });
    try {
      let res;
      if (form.id) {
        res = await apiRequest(`/api/admin/residents/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
      } else {
        res = await apiRequest('/api/admin/residents', {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      setShowForm(false);
      setForm({ ...emptyForm, hamlet_id: hamlets[0] ? String(hamlets[0].id) : '' });
      await loadData();
      await refreshSite();
      setToast({ message: res.message, error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!confirm(`Hapus data penduduk ${item.full_name} (${item.nik})?`)) return;
    try {
      await apiRequest(`/api/admin/residents/${item.id}?sync=1`, { method: 'DELETE' });
      await loadData();
      await refreshSite();
      setToast({ message: 'Data penduduk dihapus & Data Pekon diperbarui.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  const handleManualSync = async () => {
    setSaving(true);
    try {
      const res = await apiRequest('/api/admin/residents/sync', { method: 'POST' });
      await loadData();
      await refreshSite();
      setToast({ message: res.message, error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    } finally {
      setSaving(false);
    }
  };

  const downloadCsvTemplate = () => {
    const header = 'nik,kk_number,full_name,hamlet_name,rt,gender,birth_place,birth_date,religion,education,occupation,citizenship,marital_status,family_role,phone,status\n';
    const sample1 = `1813021504900001,1813021001120001,Budi Santoso,${hamlets[0]?.name || 'Pemangku I'},01,Laki-Laki,Pesisir Barat,1990-04-15,Islam,SLTA / Sederajat,Petani / Pekebun,Warga Negara Indonesia (WNI),Kawin,Kepala Keluarga,081234567890,aktif\n`;
    const sample2 = `1813025208920002,1813021001120001,Siti Aminah,${hamlets[0]?.name || 'Pemangku I'},01,Perempuan,Krui,1992-08-12,Islam,SLTA / Sederajat,Mengurus Rumah Tangga,Warga Negara Indonesia (WNI),Kawin,Istri,081234567891,aktif\n`;
    const blob = new Blob([header + sample1 + sample2], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template-data-penduduk-pekon.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = () => {
    const header = 'nik,kk_number,full_name,hamlet_name,rt,gender,birth_place,birth_date,religion,education,occupation,citizenship,marital_status,family_role,phone,status\n';
    const lines = residents.map((r) =>
      [
        r.nik,
        r.kk_number,
        `"${String(r.full_name || '').replace(/"/g, '""')}"`,
        `"${String(r.hamlet_name || '').replace(/"/g, '""')}"`,
        r.rt,
        r.gender,
        `"${String(r.birth_place || '').replace(/"/g, '""')}"`,
        r.birth_date,
        r.religion,
        `"${String(r.education || '').replace(/"/g, '""')}"`,
        `"${String(r.occupation || '').replace(/"/g, '""')}"`,
        `"${String(r.citizenship || '').replace(/"/g, '""')}"`,
        r.marital_status,
        r.family_role,
        r.phone || '',
        r.status,
      ].join(',')
    );
    const blob = new Blob([header + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'data-penduduk-pekon-way-sindi-hanuan.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    try {
      const text = await file.text();
      const rows = text.split(/\r?\n/).filter((l) => l.trim());
      if (rows.length < 2) throw new Error('File CSV kosong atau tidak memiliki baris data.');

      const splitCsvLine = (line) => {
        const res = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') inQuotes = !inQuotes;
          else if ((ch === ',' || ch === ';') && !inQuotes) {
            res.push(cur.trim());
            cur = '';
          } else cur += ch;
        }
        res.push(cur.trim());
        return res;
      };

      const headers = splitCsvLine(rows[0]).map((h) => h.toLowerCase());
      const items = rows.slice(1).map((line) => {
        const cols = splitCsvLine(line);
        const obj = {};
        headers.forEach((h, idx) => {
          obj[h] = cols[idx] || '';
        });
        return obj;
      });

      const res = await apiRequest('/api/admin/residents/import', {
        method: 'POST',
        body: JSON.stringify({ items }),
      });
      await loadData();
      await refreshSite();
      setToast({ message: res.message, error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-teal-700" /> Input Data Penduduk Pekon
          </h1>
          <p className="text-sm text-slate-500">
            Setiap data penduduk yang dimasukkan di sini otomatis menghitung seluruh grafik & tabel di{' '}
            <Link to="/admin/data" className="text-teal-700 font-bold underline">Kelola Data Pekon</Link> dan halaman publik.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setForm({ ...emptyForm, hamlet_id: hamlets[0] ? String(hamlets[0].id) : '' });
              setShowForm(!showForm);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-sm"
          >
            <UserPlus className="w-4 h-4" /> {showForm ? 'Tutup Form' : 'Tambah Penduduk'}
          </button>

          <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer">
            <Upload className="w-4 h-4" /> Import CSV
            <input type="file" accept=".csv" onChange={handleImportCsv} className="hidden" />
          </label>

          <button
            type="button"
            onClick={downloadCsvTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold"
          >
            <Download className="w-4 h-4" /> Template CSV
          </button>

          {residents.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={handleManualSync}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 hover:bg-sky-100 text-sky-800 text-xs font-bold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${saving ? 'animate-spin' : ''}`} /> Sinkronkan ke Data Pekon
          </button>
        </div>
      </div>

      {/* Ringkasan Hitungan Otomatis dari Tabel Penduduk */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Penduduk Aktif Terinput</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{summary.total_aktif || 0} Jiwa</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Laki-Laki</div>
          <div className="text-2xl font-extrabold text-sky-700 mt-0.5">{summary.total_male || 0} Jiwa</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Perempuan</div>
          <div className="text-2xl font-extrabold text-rose-600 mt-0.5">{summary.total_female || 0} Jiwa</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Kepala Keluarga (KK Unik)</div>
            <div className="text-2xl font-extrabold text-teal-700 mt-0.5">{summary.total_kk || 0} KK</div>
          </div>
          <Link to="/admin/data" className="text-xs font-bold text-teal-700 hover:underline inline-flex items-center gap-1">
            Hasil <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <StatusToast message={toast.message} error={toast.error} onClose={() => setToast({ message: '', error: '' })} />

      {/* FORM INPUT PENDUDUK */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
          <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
            <Plus className="w-4 h-4 text-teal-700" />
            {form.id ? `Edit Data Penduduk: ${form.full_name}` : 'Tambah Data Penduduk Baru'}
          </h3>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">NIK (16 Digit) *</label>
              <input
                type="text"
                required
                maxLength={16}
                value={form.nik}
                onChange={(e) => setForm({ ...form, nik: e.target.value.replace(/\D/g, '') })}
                placeholder="181302xxxxxxxxxx"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nomor KK (16 Digit) *</label>
              <input
                type="text"
                required
                maxLength={16}
                value={form.kk_number}
                onChange={(e) => setForm({ ...form, kk_number: e.target.value.replace(/\D/g, '') })}
                placeholder="181302xxxxxxxxxx"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap *</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{settings.hamlet_title || 'Pemangku'} *</label>
              <select
                required
                value={form.hamlet_id}
                onChange={(e) => setForm({ ...form, hamlet_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {hamlets.map((h) => (
                  <option key={h.id} value={h.id}>{h.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nomor RT</label>
              <input
                type="text"
                value={form.rt}
                onChange={(e) => setForm({ ...form, rt: e.target.value })}
                placeholder="01"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Kelamin *</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Laki-Laki">Laki-Laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tempat Lahir</label>
              <input
                type="text"
                value={form.birth_place}
                onChange={(e) => setForm({ ...form, birth_place: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Lahir * (Umur: {calcAge(form.birth_date)} th)</label>
              <input
                type="date"
                required
                value={form.birth_date}
                onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Agama</label>
              <select
                value={form.religion}
                onChange={(e) => setForm({ ...form, religion: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {RELIGION_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Pendidikan Terakhir</label>
              <select
                value={form.education}
                onChange={(e) => setForm({ ...form, education: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {EDUCATION_OPTIONS.map((ed) => <option key={ed} value={ed}>{ed}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Pekerjaan</label>
              <select
                value={form.occupation}
                onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {OCCUPATION_OPTIONS.map((oc) => <option key={oc} value={oc}>{oc}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kewarganegaraan</label>
              <select
                value={form.citizenship}
                onChange={(e) => setForm({ ...form, citizenship: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Warga Negara Indonesia (WNI)">Warga Negara Indonesia (WNI)</option>
                <option value="Warga Negara Asing (WNA)">Warga Negara Asing (WNA)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Status Perkawinan</label>
              <select
                value={form.marital_status}
                onChange={(e) => setForm({ ...form, marital_status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option>Belum Kawin</option>
                <option>Kawin</option>
                <option>Cerai Hidup</option>
                <option>Cerai Mati</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hubungan dalam Keluarga</label>
              <select
                value={form.family_role}
                onChange={(e) => setForm({ ...form, family_role: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option>Kepala Keluarga</option>
                <option>Istri</option>
                <option>Anak</option>
                <option>Famili Lain</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Status Kependudukan</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="aktif">Aktif (Masuk Hitungan Pekon)</option>
                <option value="pindah">Pindah Keluar</option>
                <option value="meninggal">Meninggal Dunia</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan & Perbarui Data Pekon'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {/* FILTER BAR */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari NIK, No. KK, atau Nama Penduduk..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <select
          value={filterHamlet}
          onChange={(e) => setFilterHamlet(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="">Semua {settings.hamlet_title || 'Pemangku'}</option>
          {hamlets.map((h) => (
            <option key={h.id} value={h.id}>{h.name}</option>
          ))}
        </select>
        <select
          value={filterGender}
          onChange={(e) => setFilterGender(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="">Semua Jenis Kelamin</option>
          <option value="Laki-Laki">Laki-Laki</option>
          <option value="Perempuan">Perempuan</option>
        </select>
      </div>

      {/* TABEL PENDUDUK */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">NIK / No. KK</th>
                <th className="px-4 py-3">Nama Lengkap & JK</th>
                <th className="px-4 py-3">{settings.hamlet_title || 'Pemangku'} / RT</th>
                <th className="px-4 py-3">Pendidikan & Pekerjaan</th>
                <th className="px-4 py-3">Umur / Agama</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {residents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    Belum ada data penduduk per jiwa yang dimasukkan. Klik <b>Tambah Penduduk</b> atau <b>Import CSV</b> untuk mulai mengisi — seluruh grafik di <b>Kelola Data Pekon</b> akan otomatis terhitung dari data ini.
                  </td>
                </tr>
              ) : (
                residents.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono">
                      <div className="font-bold text-slate-900">{r.nik}</div>
                      <div className="text-[11px] text-slate-400">KK: {r.kk_number}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 text-sm">{r.full_name}</div>
                      <div className="text-[11px] text-slate-500">{r.gender} • {r.family_role}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{r.hamlet_name || '-'}</div>
                      <div className="text-[11px] text-slate-400">RT {r.rt}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{r.education}</div>
                      <div className="text-[11px] text-slate-500">{r.occupation}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{calcAge(r.birth_date)} Tahun</div>
                      <div className="text-[11px] text-slate-500">{r.religion}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        r.status === 'aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setForm({ ...r, hamlet_id: String(r.hamlet_id) });
                            setShowForm(true);
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
