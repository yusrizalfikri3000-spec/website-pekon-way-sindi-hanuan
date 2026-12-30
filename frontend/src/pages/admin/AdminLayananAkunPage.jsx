import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Printer, Trash2, Plus, X, Shield } from 'lucide-react';
import { apiRequest, formatDateId } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { StatusToast } from '../../components/AdminHelpers';

export function AdminLayananPage() {
  const { settings, refreshSite } = useSite();
  const [tab, setTab] = useState('requests');
  const [requests, setRequests] = useState([]);
  const [letterTypes, setLetterTypes] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [polls, setPolls] = useState([]);
  const [guestbook, setGuestbook] = useState([]);
  const [toast, setToast] = useState({ message: '', error: '' });

  const [editingReq, setEditingReq] = useState(null);
  const [printReq, setPrintReq] = useState(null);

  const [ltForm, setLtForm] = useState({ id: null, code: '', name: '', description: '', requirementsText: '', template_body: '', is_active: 1 });
  const [pollForm, setPollForm] = useState({ question: '', optionsText: 'Sangat Baik\nBaik\nCukup\nPerlu Ditingkatkan' });

  const loadAll = async () => {
    const [r, lt, c, p, g] = await Promise.all([
      apiRequest('/api/admin/service-requests'),
      apiRequest('/api/admin/letter-types'),
      apiRequest('/api/admin/complaints'),
      apiRequest('/api/admin/polls'),
      apiRequest('/api/admin/guestbook'),
    ]);
    setRequests(r.items || []);
    setLetterTypes(lt.items || []);
    setComplaints(c.items || []);
    setPolls(p.items || []);
    setGuestbook(g.items || []);
  };
  useEffect(() => { loadAll().catch(() => {}); }, []);

  const updateRequest = async (e) => {
    e.preventDefault();
    await apiRequest(`/api/admin/service-requests/${editingReq.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        status: editingReq.status,
        letter_number: editingReq.letter_number,
        admin_notes: editingReq.admin_notes,
      }),
    });
    setEditingReq(null);
    await loadAll();
    setToast({ message: 'Status permohonan surat diperbarui.', error: '' });
  };

  const saveLetterType = async (e) => {
    e.preventDefault();
    const requirements = ltForm.requirementsText.split('\n').map((s) => s.trim()).filter(Boolean);
    const payload = { ...ltForm, requirements };
    if (ltForm.id) await apiRequest(`/api/admin/letter-types/${ltForm.id}`, { method: 'PUT', body: JSON.stringify(payload) });
    else await apiRequest('/api/admin/letter-types', { method: 'POST', body: JSON.stringify(payload) });
    setLtForm({ id: null, code: '', name: '', description: '', requirementsText: '', template_body: '', is_active: 1 });
    await loadAll();
    setToast({ message: 'Master jenis surat disimpan.', error: '' });
  };

  const updateComplaint = async (comp, status, admin_response) => {
    await apiRequest(`/api/admin/complaints/${comp.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status, admin_response }),
    });
    await loadAll();
    setToast({ message: 'Tanggapan pengaduan disimpan.', error: '' });
  };

  const createPoll = async (e) => {
    e.preventDefault();
    const options = pollForm.optionsText.split('\n').map((s) => s.trim()).filter(Boolean);
    await apiRequest('/api/admin/polls', { method: 'POST', body: JSON.stringify({ question: pollForm.question, options, is_active: 1 }) });
    setPollForm({ question: '', optionsText: 'Sangat Baik\nBaik\nCukup' });
    await loadAll();
    await refreshSite();
    setToast({ message: 'Polling baru dibuat & diaktifkan.', error: '' });
  };

  return (
    <div className="space-y-6">
      <div className="no-print space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Layanan Mandiri, Pengaduan, Polling & Buku Tamu</h1>
          <p className="text-sm text-slate-500">Proses permohonan surat warga, cetak surat resmi, dan tanggapi pengaduan</p>
        </div>

        <StatusToast message={toast.message} error={toast.error} onClose={() => setToast({ message: '', error: '' })} />

        <div className="flex flex-wrap gap-2">
          {[
            ['requests', `Permohonan Surat (${requests.length})`],
            ['letter_types', `Master Jenis Surat (${letterTypes.length})`],
            ['complaints', `Pengaduan Warga (${complaints.length})`],
            ['polls', `Polling Warga (${polls.length})`],
            ['guestbook', `Buku Tamu (${guestbook.length})`],
          ].map(([id, label]) => (
            <button key={id} type="button" onClick={() => setTab(id)} className={`px-3.5 py-2 rounded-xl text-xs font-bold ${tab === id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB: PERMOHONAN SURAT */}
      {tab === 'requests' && !printReq && (
        <div className="space-y-4 no-print">
          {editingReq && (
            <form onSubmit={updateRequest} className="bg-white rounded-2xl border-2 border-teal-600 p-5 space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold text-slate-900">Proses Surat: {editingReq.ticket_code} ({editingReq.applicant_name})</h3>
                <button type="button" onClick={() => setEditingReq(null)}><X className="w-5 h-5" /></button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Status Permohonan</label>
                  <select value={editingReq.status} onChange={(e) => setEditingReq({ ...editingReq, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                    <option value="menunggu">Menunggu</option>
                    <option value="diproses">Diproses</option>
                    <option value="selesai">Selesai (Siap Diambil)</option>
                    <option value="ditolak">Ditolak</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Nomor Surat Resmi</label>
                  <input type="text" placeholder="Contoh: 470/012/WSH-KP/XII/2026" value={editingReq.letter_number || ''} onChange={(e) => setEditingReq({ ...editingReq, letter_number: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Catatan Petugas untuk Warga</label>
                <textarea rows={2} value={editingReq.admin_notes || ''} onChange={(e) => setEditingReq({ ...editingReq, admin_notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">Simpan Perubahan</button>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {requests.map((r) => (
              <div key={r.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-slate-700">{r.ticket_code}</span>
                    <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 font-bold uppercase">{r.status}</span>
                    <span className="text-slate-400">{formatDateId(r.created_at)}</span>
                  </div>
                  <div className="font-extrabold text-slate-900">{r.applicant_name} — {r.letter_name}</div>
                  <div className="text-xs text-slate-600">NIK: {r.nik} • HP: {r.phone} • Alamat: {r.address}</div>
                  <div className="text-xs text-slate-500">Keperluan: {r.purpose}</div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button type="button" onClick={() => setEditingReq(r)} className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">
                    Proses / Status
                  </button>
                  <button type="button" onClick={() => setPrintReq(r)} className="px-3 py-2 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold inline-flex items-center gap-1">
                    <Printer className="w-3.5 h-3.5" /> Cetak Surat
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PRINT LETTER PREVIEW */}
      {printReq && (
        <div className="space-y-4">
          <div className="flex gap-2 no-print">
            <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-2">
              <Printer className="w-4 h-4" /> Cetak / Simpan PDF
            </button>
            <button type="button" onClick={() => setPrintReq(null)} className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold">
              Tutup Pratinjau
            </button>
          </div>
          <div className="bg-white p-10 max-w-3xl mx-auto border border-slate-300 shadow print:border-0 print:shadow-none text-slate-900">
            <div className="flex items-center gap-4 border-b-4 border-double border-slate-900 pb-4 mb-6">
              <img src={settings.logo_url || '/uploads/defaults/logo-pekon.svg'} alt="Logo" className="w-20 h-20 object-contain" />
              <div className="flex-1 text-center">
                <div className="text-sm font-bold uppercase">PEMERINTAH {settings.kop_surat_kota || `KABUPATEN ${settings.kabupaten}`}</div>
                <div className="text-sm font-bold uppercase">KECAMATAN {settings.kecamatan}</div>
                <div className="text-xl font-extrabold uppercase">{settings.pekon_name}</div>
                <div className="text-xs italic">{settings.alamat_kantor}</div>
              </div>
            </div>

            <div className="text-center mb-6">
              <h2 className="text-base font-extrabold uppercase underline">{printReq.letter_name}</h2>
              <div className="text-sm">Nomor: {printReq.letter_number || `${printReq.letter_code}/.../WSH-KP/2026`}</div>
            </div>

            <div className="space-y-4 text-sm leading-relaxed">
              <p>Yang bertanda tangan di bawah ini, {settings.head_title || 'Peratin'} {settings.pekon_name}, Kecamatan {settings.kecamatan}, Kabupaten {settings.kabupaten}, menerangkan dengan sebenarnya bahwa:</p>
              <table className="w-full text-sm">
                <tbody>
                  <tr><td className="py-1 w-44">Nama Lengkap</td><td>: <b>{printReq.applicant_name}</b></td></tr>
                  <tr><td className="py-1">NIK</td><td>: {printReq.nik}</td></tr>
                  <tr><td className="py-1">Nomor KK</td><td>: {printReq.kk_number || '-'}</td></tr>
                  <tr><td className="py-1">Alamat</td><td>: {printReq.address}, {settings.pekon_name}</td></tr>
                  <tr><td className="py-1">Keperluan</td><td>: {printReq.purpose}</td></tr>
                </tbody>
              </table>
              <p>{printReq.template_body}</p>
              <p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>
            </div>

            <div className="mt-12 flex justify-end">
              <div className="text-center w-64 text-sm">
                <div>{settings.pekon_name}, {formatDateId(new Date().toISOString())}</div>
                <div className="font-bold mt-1">{settings.head_title || 'Peratin'} {settings.pekon_name}</div>
                <div className="h-20" />
                <div className="font-extrabold underline">{settings.sambutan_nama}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: MASTER JENIS SURAT */}
      {tab === 'letter_types' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={saveLetterType} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
            <h3 className="font-extrabold text-slate-900">{ltForm.id ? 'Edit Jenis Surat' : 'Tambah Jenis Surat'}</h3>
            <div className="grid grid-cols-3 gap-2">
              <input type="text" required placeholder="Kode (470)" value={ltForm.code} onChange={(e) => setLtForm({ ...ltForm, code: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              <input type="text" required placeholder="Nama Surat *" value={ltForm.name} onChange={(e) => setLtForm({ ...ltForm, name: e.target.value })} className="col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <input type="text" placeholder="Deskripsi singkat" value={ltForm.description} onChange={(e) => setLtForm({ ...ltForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <textarea rows={3} placeholder="Persyaratan (1 syarat per baris)" value={ltForm.requirementsText} onChange={(e) => setLtForm({ ...ltForm, requirementsText: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <textarea rows={3} placeholder="Kalimat isi template surat" value={ltForm.template_body} onChange={(e) => setLtForm({ ...ltForm, template_body: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">Simpan Jenis Surat</button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {letterTypes.map((lt) => (
              <div key={lt.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-slate-900">{lt.code} - {lt.name}</div>
                  <div className="text-xs text-slate-500">{lt.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    let reqs = [];
                    try { reqs = JSON.parse(lt.requirements || '[]'); } catch {}
                    setLtForm({ ...lt, requirementsText: reqs.join('\n') });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-bold"
                >
                  Edit
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: PENGADUAN */}
      {tab === 'complaints' && (
        <div className="space-y-4">
          {complaints.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <span className="text-xs font-mono font-bold text-slate-500">{c.ticket_code} • {c.category}</span>
                  <h4 className="font-extrabold text-slate-900">{c.subject}</h4>
                  <div className="text-xs text-slate-500">Pelapor: {c.reporter_name} ({c.phone || '-'}) • Lokasi: {c.location || '-'}</div>
                </div>
                <span className="px-3 py-1 rounded-full bg-slate-100 text-xs font-bold uppercase h-fit">{c.status}</span>
              </div>
              <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl">{c.message}</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  defaultValue={c.admin_response || ''}
                  id={`resp-${c.id}`}
                  placeholder="Tulis tanggapan resmi pemerintah pekon..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <select id={`stat-${c.id}`} defaultValue={c.status} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                  <option value="baru">Baru</option>
                  <option value="ditindaklanjuti">Ditindaklanjuti</option>
                  <option value="selesai">Selesai</option>
                </select>
                <button
                  type="button"
                  onClick={() => updateComplaint(c, document.getElementById(`stat-${c.id}`).value, document.getElementById(`resp-${c.id}`).value)}
                  className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold"
                >
                  Simpan Tanggapan
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: POLLING */}
      {tab === 'polls' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={createPoll} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
            <h3 className="font-extrabold text-slate-900 flex items-center gap-2"><Plus className="w-4 h-4" /> Buat Polling Baru</h3>
            <input type="text" required placeholder="Pertanyaan Polling *" value={pollForm.question} onChange={(e) => setPollForm({ ...pollForm, question: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <textarea rows={4} required placeholder="Pilihan jawaban (1 per baris)" value={pollForm.optionsText} onChange={(e) => setPollForm({ ...pollForm, optionsText: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">Buat & Aktifkan</button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {polls.map((p) => (
              <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${p.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                    {p.is_active ? 'Aktif di Beranda' : 'Nonaktif'}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/polls/${p.id}`, { method: 'DELETE' });
                      await loadAll();
                      await refreshSite();
                    }}
                    className="text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="font-bold text-sm text-slate-900">{p.question}</div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  {p.options?.map((o) => <div key={o.id} className="bg-slate-50 px-2.5 py-1.5 rounded-lg flex justify-between"><span>{o.label}</span><b>{o.votes}</b></div>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: BUKU TAMU */}
      {tab === 'guestbook' && (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {guestbook.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">Belum ada catatan buku tamu.</div>
          ) : (
            guestbook.map((g) => (
              <div key={g.id} className="p-4 flex justify-between items-center text-sm">
                <div>
                  <div className="font-bold text-slate-900">{g.name} <span className="font-normal text-xs text-slate-500">({g.institution || 'Warga'})</span></div>
                  <div className="text-xs text-slate-600">Keperluan: {g.purpose} • Bertemu: {g.meet_with || '-'}</div>
                </div>
                <span className="text-xs text-slate-400">{formatDateId(g.visit_date)}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function AdminAkunPage() {
  const { user, setUser } = useOutletContext();
  const [profileForm, setProfileForm] = useState({ full_name: user?.full_name || '', email: user?.email || '', current_password: '', new_password: '' });
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({ username: '', full_name: '', email: '', role: 'operator', password: '' });
  const [toast, setToast] = useState({ message: '', error: '' });

  const loadUsers = () => apiRequest('/api/admin/users').then((r) => setUsers(r.items || []));
  useEffect(() => { loadUsers().catch(() => {}); }, []);

  const updateProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/auth/profile', { method: 'PUT', body: JSON.stringify(profileForm) });
      setUser(res.user);
      setProfileForm((p) => ({ ...p, current_password: '', new_password: '' }));
      setToast({ message: res.message, error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  const addUser = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/users', { method: 'POST', body: JSON.stringify(newUser) });
      setNewUser({ username: '', full_name: '', email: '', role: 'operator', password: '' });
      await loadUsers();
      setToast({ message: 'Operator admin baru berhasil ditambahkan.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2"><Shield className="w-6 h-6 text-teal-700" /> Akun & Keamanan Admin</h1>
        <p className="text-sm text-slate-500">Ubah password akun Anda serta kelola operator website pekon</p>
      </div>
      <StatusToast message={toast.message} error={toast.error} onClose={() => setToast({ message: '', error: '' })} />

      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={updateProfile} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-extrabold text-slate-900">Profil & Ubah Password ({user?.username})</h3>
          <input type="text" required placeholder="Nama Lengkap" value={profileForm.full_name} onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input type="email" placeholder="Email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <div className="text-xs font-bold text-slate-500">Kosongkan jika tidak ingin mengganti password:</div>
            <input type="password" placeholder="Password Saat Ini" value={profileForm.current_password} onChange={(e) => setProfileForm({ ...profileForm, current_password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <input type="password" placeholder="Password Baru (min 6 karakter)" value={profileForm.new_password} onChange={(e) => setProfileForm({ ...profileForm, new_password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <button type="submit" className="px-4 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-bold">Simpan Profil</button>
        </form>

        <div className="space-y-4">
          <form onSubmit={addUser} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <h3 className="font-extrabold text-slate-900">Tambah Operator Admin</h3>
            <div className="grid grid-cols-2 gap-3">
              <input type="text" required placeholder="Username *" value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                <option value="operator">Operator</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <input type="text" required placeholder="Nama Lengkap *" value={newUser.full_name} onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <input type="password" required placeholder="Password (min 6 karakter) *" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">Tambah Akun</button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {users.map((u) => (
              <div key={u.id} className="p-4 flex items-center justify-between text-sm">
                <div>
                  <div className="font-bold text-slate-900">{u.full_name} <span className="text-xs font-mono text-slate-400">(@{u.username})</span></div>
                  <div className="text-xs text-teal-700 font-semibold uppercase">{u.role}</div>
                </div>
                {u.id !== user?.id && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/users/${u.id}`, { method: 'DELETE' });
                      await loadUsers();
                    }}
                    className="p-2 rounded-lg bg-rose-50 text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
