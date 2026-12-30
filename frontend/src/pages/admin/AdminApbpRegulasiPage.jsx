import { useEffect, useState } from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { apiRequest, formatRupiah } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { ImageUploadField, StatusToast } from '../../components/AdminHelpers';

export function AdminApbpPage() {
  const { refreshSite } = useSite();
  const [items, setItems] = useState([]);
  const [toast, setToast] = useState({ message: '', error: '' });
  const empty = { id: null, fiscal_year: 2026, type: 'pendapatan', code: '', name: '', budget_amount: 0, realized_amount: 0, notes: '', sort_order: 1 };
  const [form, setForm] = useState(empty);

  const load = () => apiRequest('/api/admin/apbp').then((r) => setItems(r.items || []));
  useEffect(() => { load().catch(() => {}); }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (form.id) {
        await apiRequest(`/api/admin/apbp/${form.id}`, { method: 'PUT', body: JSON.stringify(form) });
      } else {
        await apiRequest('/api/admin/apbp', { method: 'POST', body: JSON.stringify(form) });
      }
      setForm(empty);
      await load();
      await refreshSite();
      setToast({ message: 'Data APBP berhasil disimpan.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  const del = async (id) => {
    if (!confirm('Hapus rincian APBP ini?')) return;
    await apiRequest(`/api/admin/apbp/${id}`, { method: 'DELETE' });
    await load();
    await refreshSite();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Transparansi APBP Pekon</h1>
        <p className="text-sm text-slate-500">Kelola anggaran dan realisasi Pendapatan & Pembelanjaan per tahun</p>
      </div>
      <StatusToast message={toast.message} error={toast.error} onClose={() => setToast({ message: '', error: '' })} />

      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={save} className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
          <h3 className="font-extrabold text-slate-900">{form.id ? 'Edit Rincian APBP' : 'Tambah Rincian APBP'}</h3>
          <div className="grid grid-cols-2 gap-3">
            <input type="number" required placeholder="Tahun" value={form.fiscal_year} onChange={(e) => setForm({ ...form, fiscal_year: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
              <option value="pendapatan">Pendapatan</option>
              <option value="belanja">Belanja</option>
            </select>
          </div>
          <input type="text" placeholder="Kode Rekening (misal: 4.2.1)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input type="text" required placeholder="Uraian Bidang / Sumber *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <div>
            <label className="text-[11px] font-bold text-slate-600">Anggaran (Rp)</label>
            <input type="number" required value={form.budget_amount} onChange={(e) => setForm({ ...form, budget_amount: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-600">Realisasi (Rp)</label>
            <input type="number" required value={form.realized_amount} onChange={(e) => setForm({ ...form, realized_amount: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <input type="text" placeholder="Keterangan singkat" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">Simpan</button>
            {form.id && <button type="button" onClick={() => setForm(empty)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>}
          </div>
        </form>

        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {items.map((item) => (
            <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold px-2 py-0.5 rounded bg-slate-900 text-white">{item.fiscal_year}</span>
                  <span className={`font-bold uppercase px-2 py-0.5 rounded ${item.type === 'pendapatan' ? 'bg-teal-50 text-teal-700' : 'bg-amber-50 text-amber-700'}`}>{item.type}</span>
                  <span className="font-mono text-slate-400">{item.code}</span>
                </div>
                <div className="font-bold text-slate-900 text-sm mt-1">{item.name}</div>
                <div className="text-xs text-slate-500">Anggaran: {formatRupiah(item.budget_amount)} • Realisasi: {formatRupiah(item.realized_amount)}</div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button type="button" onClick={() => setForm(item)} className="p-2 rounded-lg bg-slate-100 text-slate-700"><Edit2 className="w-4 h-4" /></button>
                <button type="button" onClick={() => del(item.id)} className="p-2 rounded-lg bg-rose-50 text-rose-600"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminRegulasiPage() {
  const [items, setItems] = useState([]);
  const [toast, setToast] = useState({ message: '', error: '' });
  const empty = { id: null, category: 'produk_hukum', doc_type: 'Peraturan Pekon (Perpek)', doc_number: '', year: 2026, title: '', description: '', file_url: '', published_date: '2026-01-15', is_published: 1 };
  const [form, setForm] = useState(empty);

  const load = () => apiRequest('/api/admin/regulations').then((r) => setItems(r.items || []));
  useEffect(() => { load().catch(() => {}); }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (form.id) {
        await apiRequest(`/api/admin/regulations/${form.id}`, { method: 'PUT', body: JSON.stringify(form) });
      } else {
        await apiRequest('/api/admin/regulations', { method: 'POST', body: JSON.stringify(form) });
      }
      setForm(empty);
      await load();
      setToast({ message: 'Dokumen regulasi berhasil disimpan.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  const del = async (id) => {
    if (!confirm('Hapus dokumen ini?')) return;
    await apiRequest(`/api/admin/regulations/${id}`, { method: 'DELETE' });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Regulasi & Informasi Publik (PPID)</h1>
        <p className="text-sm text-slate-500">Kelola Peraturan Pekon, Keputusan Peratin, dan berkas Informasi Publik</p>
      </div>
      <StatusToast message={toast.message} error={toast.error} onClose={() => setToast({ message: '', error: '' })} />

      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={save} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
          <h3 className="font-extrabold text-slate-900">{form.id ? 'Edit Dokumen' : 'Tambah Dokumen'}</h3>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
            <option value="produk_hukum">Produk Hukum</option>
            <option value="informasi_publik">Informasi Publik (PPID)</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input type="text" required placeholder="Jenis (Perpek / SK)" value={form.doc_type} onChange={(e) => setForm({ ...form, doc_type: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <input type="text" required placeholder="Nomor Dokumen" value={form.doc_number} onChange={(e) => setForm({ ...form, doc_number: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="number" required placeholder="Tahun" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <input type="date" value={form.published_date} onChange={(e) => setForm({ ...form, published_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <input type="text" required placeholder="Judul Dokumen *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <textarea rows={2} placeholder="Ringkasan isi" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <ImageUploadField label="File Lampiran (PDF / Gambar)" value={form.file_url} onChange={(v) => setForm({ ...form, file_url: v })} accept=".pdf,image/*" />
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">Simpan</button>
            {form.id && <button type="button" onClick={() => setForm(empty)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>}
          </div>
        </form>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {items.map((doc) => (
            <div key={doc.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-teal-700 font-bold">{doc.doc_type} • No. {doc.doc_number} ({doc.year})</div>
                <div className="font-bold text-sm text-slate-900">{doc.title}</div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button type="button" onClick={() => setForm(doc)} className="p-2 rounded-lg bg-slate-100 text-slate-700"><Edit2 className="w-4 h-4" /></button>
                <button type="button" onClick={() => del(doc.id)} className="p-2 rounded-lg bg-rose-50 text-rose-600"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
