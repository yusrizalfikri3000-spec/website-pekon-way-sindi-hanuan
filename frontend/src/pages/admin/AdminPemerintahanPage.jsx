import { useEffect, useState } from 'react';
import { Building2, Edit2, Plus, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { ImageUploadField, StatusToast } from '../../components/AdminHelpers';

export default function AdminPemerintahanPage() {
  const { refreshSite } = useSite();
  const [tab, setTab] = useState('officials');
  const [officials, setOfficials] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [toast, setToast] = useState({ message: '', error: '' });

  const emptyOff = { id: null, name: '', nip_niap: '', position: '', group_type: 'pemerintah', bio: '', phone: '', photo_url: '/uploads/defaults/avatar-staff.svg', sort_order: 1, is_active: 1 };
  const [offForm, setOffForm] = useState(emptyOff);

  const emptyInst = { id: null, name: '', short_name: '', leader_name: '', member_count: 0, description: '', programs: '', sort_order: 1, is_active: 1 };
  const [instForm, setInstForm] = useState(emptyInst);

  const loadData = async () => {
    const [o, i] = await Promise.all([
      apiRequest('/api/admin/officials'),
      apiRequest('/api/admin/institutions'),
    ]);
    setOfficials(o.items || []);
    setInstitutions(i.items || []);
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const saveOfficial = async (e) => {
    e.preventDefault();
    try {
      if (offForm.id) {
        await apiRequest(`/api/admin/officials/${offForm.id}`, { method: 'PUT', body: JSON.stringify(offForm) });
      } else {
        await apiRequest('/api/admin/officials', { method: 'POST', body: JSON.stringify(offForm) });
      }
      setOffForm(emptyOff);
      await loadData();
      await refreshSite();
      setToast({ message: 'Data aparatur berhasil disimpan.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  const deleteOfficial = async (id) => {
    if (!confirm('Hapus aparatur ini?')) return;
    await apiRequest(`/api/admin/officials/${id}`, { method: 'DELETE' });
    await loadData();
    await refreshSite();
  };

  const saveInstitution = async (e) => {
    e.preventDefault();
    try {
      if (instForm.id) {
        await apiRequest(`/api/admin/institutions/${instForm.id}`, { method: 'PUT', body: JSON.stringify(instForm) });
      } else {
        await apiRequest('/api/admin/institutions', { method: 'POST', body: JSON.stringify(instForm) });
      }
      setInstForm(emptyInst);
      await loadData();
      setToast({ message: 'Data lembaga berhasil disimpan.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  const deleteInstitution = async (id) => {
    if (!confirm('Hapus lembaga ini?')) return;
    await apiRequest(`/api/admin/institutions/${id}`, { method: 'DELETE' });
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Aparatur & Lembaga Pekon</h1>
          <p className="text-sm text-slate-500">Kelola susunan Peratin, Perangkat Pekon, LHP, Kepala Pemangku, dan Lembaga Masyarakat</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setTab('officials')} className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${tab === 'officials' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200'}`}>
            <Building2 className="w-4 h-4" /> Aparatur & LHP ({officials.length})
          </button>
          <button type="button" onClick={() => setTab('institutions')} className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${tab === 'institutions' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200'}`}>
            <Users className="w-4 h-4" /> Lembaga Masyarakat ({institutions.length})
          </button>
        </div>
      </div>

      <StatusToast message={toast.message} error={toast.error} onClose={() => setToast({ message: '', error: '' })} />

      {tab === 'officials' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={saveOfficial} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
            <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-teal-700" /> {offForm.id ? 'Edit Aparatur' : 'Tambah Aparatur'}
            </h3>
            <input type="text" required placeholder="Nama Lengkap & Gelar *" value={offForm.name} onChange={(e) => setOffForm({ ...offForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <input type="text" required placeholder="Jabatan (misal: Peratin / Kaur Keuangan) *" value={offForm.position} onChange={(e) => setOffForm({ ...offForm, position: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <select value={offForm.group_type} onChange={(e) => setOffForm({ ...offForm, group_type: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                <option value="pemerintah">Pemerintah Pekon</option>
                <option value="pemangku">Kepala Pemangku</option>
                <option value="lhp">LHP</option>
              </select>
              <input type="number" placeholder="Urutan" value={offForm.sort_order} onChange={(e) => setOffForm({ ...offForm, sort_order: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="NIAP / SK" value={offForm.nip_niap} onChange={(e) => setOffForm({ ...offForm, nip_niap: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              <input type="text" placeholder="No. HP" value={offForm.phone} onChange={(e) => setOffForm({ ...offForm, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <ImageUploadField label="Foto Aparatur" value={offForm.photo_url} onChange={(v) => setOffForm({ ...offForm, photo_url: v })} />
            <textarea rows={2} placeholder="Tugas / Bio singkat" value={offForm.bio} onChange={(e) => setOffForm({ ...offForm, bio: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">Simpan</button>
              {offForm.id && <button type="button" onClick={() => setOffForm(emptyOff)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {officials.map((o) => (
              <div key={o.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img src={o.photo_url || '/uploads/defaults/avatar-staff.svg'} alt="" className="w-12 h-12 rounded-xl object-cover" />
                  <div>
                    <div className="font-bold text-sm text-slate-900">{o.name}</div>
                    <div className="text-xs text-teal-700 font-semibold">{o.position} <span className="text-slate-400">({o.group_type})</span></div>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setOffForm(o)} className="p-2 rounded-lg bg-slate-100 text-slate-700"><Edit2 className="w-4 h-4" /></button>
                  <button type="button" onClick={() => deleteOfficial(o.id)} className="p-2 rounded-lg bg-rose-50 text-rose-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'institutions' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={saveInstitution} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
            <h3 className="font-extrabold text-slate-900">{instForm.id ? 'Edit Lembaga' : 'Tambah Lembaga'}</h3>
            <input type="text" required placeholder="Nama Lengkap Lembaga *" value={instForm.name} onChange={(e) => setInstForm({ ...instForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="Singkatan (TP PKK)" value={instForm.short_name} onChange={(e) => setInstForm({ ...instForm, short_name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              <input type="number" placeholder="Jml Anggota" value={instForm.member_count} onChange={(e) => setInstForm({ ...instForm, member_count: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <input type="text" placeholder="Nama Ketua" value={instForm.leader_name} onChange={(e) => setInstForm({ ...instForm, leader_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <textarea rows={3} placeholder="Deskripsi lembaga" value={instForm.description} onChange={(e) => setInstForm({ ...instForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <input type="text" placeholder="Program kerja (pisahkan dengan koma)" value={instForm.programs} onChange={(e) => setInstForm({ ...instForm, programs: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">Simpan</button>
              {instForm.id && <button type="button" onClick={() => setInstForm(emptyInst)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {institutions.map((i) => (
              <div key={i.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-slate-900">{i.name} ({i.short_name})</div>
                  <div className="text-xs text-slate-500">Ketua: {i.leader_name} • {i.member_count} anggota</div>
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setInstForm(i)} className="p-2 rounded-lg bg-slate-100 text-slate-700"><Edit2 className="w-4 h-4" /></button>
                  <button type="button" onClick={() => deleteInstitution(i.id)} className="p-2 rounded-lg bg-rose-50 text-rose-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
