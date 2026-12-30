import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, FileCheck2, MessageSquareWarning, Search, BookOpenCheck, Send } from 'lucide-react';
import { apiRequest, formatDateId } from '../../lib/api';

const STATUS_BADGE = {
  menunggu: 'bg-amber-100 text-amber-800',
  diproses: 'bg-sky-100 text-sky-800',
  selesai: 'bg-emerald-100 text-emerald-800',
  ditolak: 'bg-rose-100 text-rose-800',
  baru: 'bg-amber-100 text-amber-800',
  ditindaklanjuti: 'bg-sky-100 text-sky-800',
};

export default function LayananPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'surat';

  const [letterTypes, setLetterTypes] = useState([]);
  const [letterForm, setLetterForm] = useState({
    letter_type_id: '',
    applicant_name: '',
    nik: '',
    kk_number: '',
    phone: '',
    address: '',
    purpose: '',
  });
  const [letterResult, setLetterResult] = useState(null);
  const [letterError, setLetterError] = useState('');
  const [submittingLetter, setSubmittingLetter] = useState(false);

  const [trackQuery, setTrackQuery] = useState('');
  const [trackItems, setTrackItems] = useState([]);
  const [trackSearched, setTrackSearched] = useState(false);

  const [complaints, setComplaints] = useState([]);
  const [compForm, setCompForm] = useState({
    reporter_name: '',
    phone: '',
    category: 'Infrastruktur',
    subject: '',
    location: '',
    message: '',
  });
  const [compResult, setCompResult] = useState(null);
  const [compError, setCompError] = useState('');

  const [guestForm, setGuestForm] = useState({ name: '', institution: '', phone: '', meet_with: '', purpose: '' });
  const [guestMsg, setGuestMsg] = useState('');

  useEffect(() => {
    apiRequest('/api/public/letter-types').then((res) => {
      const items = res.items || [];
      setLetterTypes(items);
      if (items[0]) {
        setLetterForm((prev) => ({ ...prev, letter_type_id: String(items[0].id) }));
      }
    }).catch(() => {});

    apiRequest('/api/public/complaints').then((res) => setComplaints(res.items || [])).catch(() => {});
  }, []);

  const selectedLetter = letterTypes.find((l) => String(l.id) === String(letterForm.letter_type_id));

  const submitLetter = async (e) => {
    e.preventDefault();
    setLetterError('');
    setLetterResult(null);
    setSubmittingLetter(true);
    try {
      const res = await apiRequest('/api/public/service-requests', {
        method: 'POST',
        body: JSON.stringify(letterForm),
      });
      setLetterResult(res);
      setLetterForm((prev) => ({ ...prev, applicant_name: '', nik: '', kk_number: '', phone: '', address: '', purpose: '' }));
    } catch (err) {
      setLetterError(err.message);
    } finally {
      setSubmittingLetter(false);
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!trackQuery.trim()) return;
    const res = await apiRequest(`/api/public/service-requests/track?query=${encodeURIComponent(trackQuery.trim())}`);
    setTrackItems(res.items || []);
    setTrackSearched(true);
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    setCompError('');
    setCompResult(null);
    try {
      const res = await apiRequest('/api/public/complaints', {
        method: 'POST',
        body: JSON.stringify(compForm),
      });
      setCompResult(res);
      setCompForm({ reporter_name: '', phone: '', category: 'Infrastruktur', subject: '', location: '', message: '' });
      const list = await apiRequest('/api/public/complaints');
      setComplaints(list.items || []);
    } catch (err) {
      setCompError(err.message);
    }
  };

  const submitGuestbook = async (e) => {
    e.preventDefault();
    setGuestMsg('');
    try {
      const res = await apiRequest('/api/public/guestbook', {
        method: 'POST',
        body: JSON.stringify(guestForm),
      });
      setGuestMsg(res.message);
      setGuestForm({ name: '', institution: '', phone: '', meet_with: '', purpose: '' });
    } catch (err) {
      setGuestMsg(err.message);
    }
  };

  const tabs = [
    { id: 'surat', label: 'Ajukan Surat Online', icon: FileCheck2 },
    { id: 'lacak', label: 'Lacak Status Surat', icon: Search },
    { id: 'pengaduan', label: 'Pengaduan Masyarakat', icon: MessageSquareWarning },
    { id: 'tamu', label: 'Buku Tamu Pekon', icon: BookOpenCheck },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-teal-800 to-sky-800 rounded-3xl p-8 text-white">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-200">Pelayanan Publik Digital</span>
        <h1 className="text-3xl font-extrabold mt-1">Layanan Mandiri & Pengaduan Warga</h1>
        <p className="text-sm text-teal-100 mt-1">Ajukan permohonan surat administrasi, lacak proses surat, dan sampaikan aspirasi secara online</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSearchParams({ tab: t.id })}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
                activeTab === t.id ? 'bg-pekon-primary text-white shadow' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: AJUKAN SURAT */}
      {activeTab === 'surat' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5">
            <h2 className="text-xl font-extrabold text-slate-900">Formulir Permohonan Surat Online</h2>

            {letterResult && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
                <div className="font-bold flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-emerald-600" /> {letterResult.message}</div>
                <div className="text-sm">Kode Tiket Pelacakan: <span className="font-mono font-extrabold text-base bg-white px-2 py-0.5 rounded border">{letterResult.ticket_code}</span></div>
              </div>
            )}
            {letterError && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{letterError}</div>}

            <form onSubmit={submitLetter} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Surat *</label>
                <select
                  value={letterForm.letter_type_id}
                  onChange={(e) => setLetterForm({ ...letterForm, letter_type_id: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  required
                >
                  {letterTypes.map((lt) => (
                    <option key={lt.id} value={lt.id}>{lt.code} - {lt.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap (Sesuai KTP) *</label>
                  <input
                    type="text"
                    required
                    value={letterForm.applicant_name}
                    onChange={(e) => setLetterForm({ ...letterForm, applicant_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">NIK (16 Digit) *</label>
                  <input
                    type="text"
                    required
                    maxLength={16}
                    value={letterForm.nik}
                    onChange={(e) => setLetterForm({ ...letterForm, nik: e.target.value.replace(/\D/g, '') })}
                    placeholder="181302xxxxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nomor KK</label>
                  <input
                    type="text"
                    maxLength={16}
                    value={letterForm.kk_number}
                    onChange={(e) => setLetterForm({ ...letterForm, kk_number: e.target.value.replace(/\D/g, '') })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">No. HP / WhatsApp *</label>
                  <input
                    type="text"
                    required
                    value={letterForm.phone}
                    onChange={(e) => setLetterForm({ ...letterForm, phone: e.target.value })}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Alamat / Pemangku *</label>
                <input
                  type="text"
                  required
                  value={letterForm.address}
                  onChange={(e) => setLetterForm({ ...letterForm, address: e.target.value })}
                  placeholder="Contoh: Pemangku I Way Hanuan"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Keperluan / Keterangan Tambahan *</label>
                <textarea
                  rows={3}
                  required
                  value={letterForm.purpose}
                  onChange={(e) => setLetterForm({ ...letterForm, purpose: e.target.value })}
                  placeholder="Tuliskan tujuan pembuatan surat (misal: persyaratan melamar kerja / pengajuan beasiswa / izin usaha)..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submittingLetter}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-pekon-primary text-white font-bold text-sm hover:opacity-95 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {submittingLetter ? 'Mengirim...' : 'Kirim Permohonan Surat'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-4 space-y-4">
            {selectedLetter && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                <span className="text-xs font-bold text-pekon-primary uppercase">Persyaratan Surat</span>
                <h3 className="font-extrabold text-slate-900">{selectedLetter.name}</h3>
                <p className="text-xs text-slate-600">{selectedLetter.description}</p>
                <div className="pt-2 border-t border-slate-100">
                  <div className="text-xs font-bold text-slate-800 mb-2">Berkas yang perlu disiapkan saat pengambilan:</div>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {(selectedLetter.requirements || []).map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LACAK SURAT */}
      {activeTab === 'lacak' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Lacak Status Permohonan Surat</h2>
            <p className="text-sm text-slate-500">Masukkan Kode Tiket (contoh: SRT-2026-0001) atau NIK 16 digit Anda</p>
          </div>
          <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3 max-w-xl">
            <input
              type="text"
              value={trackQuery}
              onChange={(e) => setTrackQuery(e.target.value)}
              placeholder="Contoh: SRT-2026-0001 atau 1813021504900001"
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-pekon-primary text-white font-bold text-sm">
              Cek Status
            </button>
          </form>

          {trackSearched && (
            <div className="space-y-3 pt-2">
              {trackItems.length === 0 ? (
                <p className="text-sm text-slate-500">Tidak ditemukan permohonan surat dengan kode tiket atau NIK tersebut.</p>
              ) : (
                trackItems.map((item) => (
                  <div key={item.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-slate-500">{item.ticket_code}</span>
                        <h4 className="font-extrabold text-slate-900">{item.letter_name}</h4>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${STATUS_BADGE[item.status] || 'bg-slate-200'}`}>
                        {item.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      Pemohon: <b>{item.applicant_name}</b> • Tanggal: {formatDateId(item.created_at)}
                    </div>
                    {item.letter_number && (
                      <div className="text-xs text-teal-800 font-semibold">Nomor Surat Resmi: {item.letter_number}</div>
                    )}
                    {item.admin_notes && (
                      <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-700">
                        <b>Catatan Petugas:</b> {item.admin_notes}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PENGADUAN */}
      {activeTab === 'pengaduan' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900">Sampaikan Pengaduan / Aspirasi</h2>
            {compResult && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
                {compResult.message} Kode Aduan: <b>{compResult.ticket_code}</b>
              </div>
            )}
            {compError && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{compError}</div>}

            <form onSubmit={submitComplaint} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Nama Pelapor *"
                  value={compForm.reporter_name}
                  onChange={(e) => setCompForm({ ...compForm, reporter_name: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  type="text"
                  placeholder="No. HP / WhatsApp"
                  value={compForm.phone}
                  onChange={(e) => setCompForm({ ...compForm, phone: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <select
                  value={compForm.category}
                  onChange={(e) => setCompForm({ ...compForm, category: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option>Infrastruktur</option>
                  <option>Pelayanan Publik</option>
                  <option>Bantuan Sosial</option>
                  <option>Keamanan & Ketertiban</option>
                  <option>Lainnya</option>
                </select>
                <input
                  type="text"
                  placeholder="Lokasi Kejadian (Pemangku)"
                  value={compForm.location}
                  onChange={(e) => setCompForm({ ...compForm, location: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Judul Laporan / Pengaduan *"
                value={compForm.subject}
                onChange={(e) => setCompForm({ ...compForm, subject: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <textarea
                rows={4}
                required
                placeholder="Uraikan pengaduan atau usulan Anda dengan jelas *"
                value={compForm.message}
                onChange={(e) => setCompForm({ ...compForm, message: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-pekon-primary text-white font-bold text-sm">
                Kirim Pengaduan
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-extrabold text-slate-900 text-lg">Daftar Pengaduan & Tindak Lanjut</h3>
            {complaints.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-slate-500">{c.ticket_code} • {c.category}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${STATUS_BADGE[c.status] || 'bg-slate-100'}`}>
                    {c.status}
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm">{c.subject}</h4>
                <p className="text-xs text-slate-600">{c.message}</p>
                {c.admin_response && (
                  <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-100 text-xs text-teal-900">
                    <b>Tanggapan Pemerintah Pekon:</b> {c.admin_response}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: BUKU TAMU */}
      {activeTab === 'tamu' && (
        <div className="max-w-2xl bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">Buku Tamu Digital Kantor Pekon</h2>
          {guestMsg && <div className="p-3 rounded-xl bg-teal-50 text-teal-800 text-sm font-medium">{guestMsg}</div>}
          <form onSubmit={submitGuestbook} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Nama Lengkap Tamu *"
              value={guestForm.name}
              onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Instansi / Alamat Asal"
                value={guestForm.institution}
                onChange={(e) => setGuestForm({ ...guestForm, institution: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                placeholder="Nomor Telepon / WA"
                value={guestForm.phone}
                onChange={(e) => setGuestForm({ ...guestForm, phone: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Bertemu Dengan (Peratin / Sekdes / Kasi)"
              value={guestForm.meet_with}
              onChange={(e) => setGuestForm({ ...guestForm, meet_with: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <textarea
              rows={3}
              required
              placeholder="Keperluan Kunjungan *"
              value={guestForm.purpose}
              onChange={(e) => setGuestForm({ ...guestForm, purpose: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-pekon-primary text-white font-bold text-sm">
              Simpan Buku Tamu
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
