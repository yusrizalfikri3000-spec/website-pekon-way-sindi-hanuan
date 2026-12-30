import { useEffect, useState } from 'react';
import { Award, Building2, Landmark, Palette, RefreshCw, Save, Search, Sliders, UserCheck, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { ImageUploadField, StatusToast } from '../../components/AdminHelpers';

export default function AdminSettingsPage() {
  const { refreshSite } = useSite();
  const [form, setForm] = useState(null);
  const [tab, setTab] = useState('identity');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ message: '', error: '' });
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState([]);
  const [syncingPrayer, setSyncingPrayer] = useState(false);
  const [livePrayer, setLivePrayer] = useState(null);

  useEffect(() => {
    apiRequest('/api/admin/settings')
      .then((res) => {
        setForm(res.settings || {});
        if (res.settings?.prayer_cache) setLivePrayer(res.settings.prayer_cache);
      })
      .catch((err) => setToast({ message: '', error: err.message }));
  }, []);

  if (!form) return <div className="text-sm text-slate-500">Memuat pengaturan pekon...</div>;

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateModule = (key, value) => {
    setForm((prev) => ({
      ...prev,
      modules_enabled: { ...(prev.modules_enabled || {}), [key]: value },
    }));
  };

  const updatePrayer = (key, value) => {
    setForm((prev) => ({
      ...prev,
      prayer_times: { ...(prev.prayer_times || {}), [key]: value },
    }));
  };

  const saveAll = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setToast({ message: '', error: '' });
    try {
      const res = await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ settings: form, category: tab }),
      });
      setForm(res.settings);
      await refreshSite();
      setToast({ message: res.message || 'Pengaturan berhasil disimpan & langsung aktif di website!', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'identity', label: 'Identitas, Kontak & Peta', icon: Building2 },
    { id: 'appearance', label: 'Logo, Tema Warna & Sosmed', icon: Palette },
    { id: 'sambutan', label: 'Sambutan Peratin', icon: UserCheck },
    { id: 'profile', label: 'Profil, Visi, Misi & Batas', icon: Landmark },
    { id: 'idm', label: 'Status IDM & SDGs', icon: Award },
    { id: 'modules', label: 'Modul Widget, Sholat & Surat', icon: Sliders },
  ];

  const workingHours = Array.isArray(form.working_hours) ? form.working_hours : [];
  const misiList = Array.isArray(form.profil_misi) ? form.profil_misi : [];
  const sdgsList = Array.isArray(form.sdgs_details) ? form.sdgs_details : [];
  const modules = form.modules_enabled || {};
  const prayer = form.prayer_times || {};
  const prayerConfig = form.prayer_config || { mode: 'auto', city_id: '1008', city_name: 'KAB. PESISIR BARAT, LAMPUNG' };

  const searchCities = async () => {
    if (!cityQuery.trim()) return;
    try {
      const res = await apiRequest(`/api/admin/prayer-cities?q=${encodeURIComponent(cityQuery.trim())}`);
      setCityResults(res.items || []);
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  const syncPrayerNow = async (overrideCfg = {}) => {
    setSyncingPrayer(true);
    try {
      const payload = { ...prayerConfig, ...overrideCfg };
      const res = await apiRequest('/api/admin/prayer-sync', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      updateField('prayer_config', res.prayer_config);
      setLivePrayer(res.prayerTimes);
      await refreshSite();
      setToast({ message: res.message, error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    } finally {
      setSyncingPrayer(false);
    }
  };

  return (
    <form onSubmit={saveAll} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Pengaturan Website Pekon</h1>
          <p className="text-sm text-slate-500">Ubah seluruh identitas, logo, warna tema, sambutan, visi-misi, IDM, dan fitur website dari sini</p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}
        </button>
      </div>

      <StatusToast message={toast.message} error={toast.error} onClose={() => setToast({ message: '', error: '' })} />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                tab === t.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
        {/* TAB 1: IDENTITY */}
        {tab === 'identity' && (
          <div className="space-y-5">
            <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">Identitas Wilayah & Kontak Kantor</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Pekon / Desa</label>
                <input type="text" value={form.pekon_name || ''} onChange={(e) => updateField('pekon_name', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Sebutan Kepala (Peratin / Kepala Desa)</label>
                <input type="text" value={form.head_title || ''} onChange={(e) => updateField('head_title', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Sebutan Wilayah (Pemangku / Dusun)</label>
                <input type="text" value={form.hamlet_title || ''} onChange={(e) => updateField('hamlet_title', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kecamatan</label>
                <input type="text" value={form.kecamatan || ''} onChange={(e) => updateField('kecamatan', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kabupaten</label>
                <input type="text" value={form.kabupaten || ''} onChange={(e) => updateField('kabupaten', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Provinsi</label>
                <input type="text" value={form.provinsi || ''} onChange={(e) => updateField('provinsi', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kode Wilayah / Pekon</label>
                <input type="text" value={form.kode_pekon || ''} onChange={(e) => updateField('kode_pekon', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kode Pos</label>
                <input type="text" value={form.kode_pos || ''} onChange={(e) => updateField('kode_pos', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email Resmi</label>
                <input type="email" value={form.email || ''} onChange={(e) => updateField('email', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nomor Telepon</label>
                <input type="text" value={form.phone || ''} onChange={(e) => updateField('phone', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nomor WhatsApp (Format 628...)</label>
                <input type="text" value={form.whatsapp || ''} onChange={(e) => updateField('whatsapp', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tagline Website</label>
              <input type="text" value={form.tagline || ''} onChange={(e) => updateField('tagline', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Lengkap Kantor Pekon</label>
              <textarea rows={2} value={form.alamat_kantor || ''} onChange={(e) => updateField('alamat_kantor', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>

            <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Koordinat Peta (Latitude)</label>
                <input type="number" step="0.0001" value={form.map_lat ?? -5.0683} onChange={(e) => updateField('map_lat', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Koordinat Peta (Longitude)</label>
                <input type="number" step="0.0001" value={form.map_lng ?? 103.925} onChange={(e) => updateField('map_lng', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Zoom Default Peta</label>
                <input type="number" value={form.map_zoom ?? 14} onChange={(e) => updateField('map_zoom', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>

            {/* Working Hours */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Jam Kerja Kantor Pekon</label>
                <button
                  type="button"
                  onClick={() => updateField('working_hours', [...workingHours, { day: 'Hari Baru', hours: '08:00 - 15:00 WIB', open: true }])}
                  className="inline-flex items-center gap-1 text-xs font-bold text-teal-700"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Baris
                </button>
              </div>
              {workingHours.map((wh, idx) => (
                <div key={idx} className="grid sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={wh.day}
                    onChange={(e) => {
                      const next = [...workingHours];
                      next[idx] = { ...wh, day: e.target.value };
                      updateField('working_hours', next);
                    }}
                    className="sm:col-span-4 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    type="text"
                    value={wh.hours}
                    onChange={(e) => {
                      const next = [...workingHours];
                      next[idx] = { ...wh, hours: e.target.value };
                      updateField('working_hours', next);
                    }}
                    className="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <label className="sm:col-span-2 flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={!!wh.open}
                      onChange={(e) => {
                        const next = [...workingHours];
                        next[idx] = { ...wh, open: e.target.checked };
                        updateField('working_hours', next);
                      }}
                    />
                    Buka
                  </label>
                  <button
                    type="button"
                    onClick={() => updateField('working_hours', workingHours.filter((_, i) => i !== idx))}
                    className="sm:col-span-1 text-rose-600 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: APPEARANCE */}
        {tab === 'appearance' && (
          <div className="space-y-5">
            <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">Logo, Banner, Warna Tema & Media Sosial</h2>
            <div className="grid md:grid-cols-2 gap-5">
              <ImageUploadField label="Logo Pekon" value={form.logo_url} onChange={(v) => updateField('logo_url', v)} />
              <ImageUploadField label="Banner Latar Hero" value={form.hero_banner_url} onChange={(v) => updateField('hero_banner_url', v)} />
            </div>

            <div className="grid sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Warna Utama (Primary)</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.primary_color || '#0f766e'} onChange={(e) => updateField('primary_color', e.target.value)} className="w-12 h-10 rounded cursor-pointer border" />
                  <input type="text" value={form.primary_color || ''} onChange={(e) => updateField('primary_color', e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Warna Sekunder (Secondary)</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.secondary_color || '#0284c7'} onChange={(e) => updateField('secondary_color', e.target.value)} className="w-12 h-10 rounded cursor-pointer border" />
                  <input type="text" value={form.secondary_color || ''} onChange={(e) => updateField('secondary_color', e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Warna Aksen (Accent)</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.accent_color || '#d97706'} onChange={(e) => updateField('accent_color', e.target.value)} className="w-12 h-10 rounded cursor-pointer border" />
                  <input type="text" value={form.accent_color || ''} onChange={(e) => updateField('accent_color', e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">URL Facebook</label>
                <input type="text" value={form.social_facebook || ''} onChange={(e) => updateField('social_facebook', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">URL Instagram</label>
                <input type="text" value={form.social_instagram || ''} onChange={(e) => updateField('social_instagram', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">URL YouTube</label>
                <input type="text" value={form.social_youtube || ''} onChange={(e) => updateField('social_youtube', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">URL TikTok</label>
                <input type="text" value={form.social_tiktok || ''} onChange={(e) => updateField('social_tiktok', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi Footer Website</label>
              <textarea rows={2} value={form.footer_text || ''} onChange={(e) => updateField('footer_text', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teks Hak Cipta (Copyright)</label>
              <input type="text" value={form.copyright_text || ''} onChange={(e) => updateField('copyright_text', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
          </div>
        )}

        {/* TAB 3: SAMBUTAN */}
        {tab === 'sambutan' && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">Sambutan Kepala Pekon / Peratin</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Peratin</label>
                <input type="text" value={form.sambutan_nama || ''} onChange={(e) => updateField('sambutan_nama', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jabatan</label>
                <input type="text" value={form.sambutan_jabatan || ''} onChange={(e) => updateField('sambutan_jabatan', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>
            <ImageUploadField label="Foto Peratin" value={form.sambutan_foto} onChange={(v) => updateField('sambutan_foto', v)} />
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Judul Sambutan</label>
              <input type="text" value={form.sambutan_judul || ''} onChange={(e) => updateField('sambutan_judul', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Isi Sambutan</label>
              <textarea rows={7} value={form.sambutan_isi || ''} onChange={(e) => updateField('sambutan_isi', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
          </div>
        )}

        {/* TAB 4: PROFIL & VISI MISI */}
        {tab === 'profile' && (
          <div className="space-y-5">
            <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">Profil, Sejarah, Visi, Misi & Batas Wilayah</h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sejarah & Gambaran Umum Pekon</label>
              <textarea rows={5} value={form.profil_sejarah || ''} onChange={(e) => updateField('profil_sejarah', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Visi Pekon</label>
              <textarea rows={2} value={form.profil_visi || ''} onChange={(e) => updateField('profil_visi', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Daftar Misi Pekon</label>
                <button
                  type="button"
                  onClick={() => updateField('profil_misi', [...misiList, ''])}
                  className="inline-flex items-center gap-1 text-xs font-bold text-teal-700"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Misi
                </button>
              </div>
              {misiList.map((m, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={m}
                    onChange={(e) => {
                      const next = [...misiList];
                      next[idx] = e.target.value;
                      updateField('profil_misi', next);
                    }}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => updateField('profil_misi', misiList.filter((_, i) => i !== idx))}
                    className="p-2 text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Luas Wilayah</label>
                <input type="text" value={form.luas_wilayah || ''} onChange={(e) => updateField('luas_wilayah', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Batas Utara</label>
                <input type="text" value={form.batas_utara || ''} onChange={(e) => updateField('batas_utara', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Batas Selatan</label>
                <input type="text" value={form.batas_selatan || ''} onChange={(e) => updateField('batas_selatan', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Batas Timur</label>
                <input type="text" value={form.batas_timur || ''} onChange={(e) => updateField('batas_timur', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Batas Barat</label>
                <input type="text" value={form.batas_barat || ''} onChange={(e) => updateField('batas_barat', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: IDM & SDGS */}
        {tab === 'idm' && (
          <div className="space-y-5">
            <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">Indeks Desa Membangun (IDM) & SDGs Pekon</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tahun IDM</label>
                <input type="number" value={form.idm_tahun || 2025} onChange={(e) => updateField('idm_tahun', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Skor IDM</label>
                <input type="number" step="0.0001" value={form.idm_skor || 0} onChange={(e) => updateField('idm_skor', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status IDM</label>
                <select value={form.idm_status || 'Maju'} onChange={(e) => updateField('idm_status', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                  <option>Sangat Tertinggal</option>
                  <option>Tertinggal</option>
                  <option>Berkembang</option>
                  <option>Maju</option>
                  <option>Mandiri</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target Status</label>
                <input type="text" value={form.idm_target_status || ''} onChange={(e) => updateField('idm_target_status', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Skor IKS (Sosial)</label>
                <input type="number" step="0.001" value={form.idm_iks || 0} onChange={(e) => updateField('idm_iks', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Skor IKE (Ekonomi)</label>
                <input type="number" step="0.001" value={form.idm_ike || 0} onChange={(e) => updateField('idm_ike', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Skor IKL (Lingkungan)</label>
                <input type="number" step="0.001" value={form.idm_ikl || 0} onChange={(e) => updateField('idm_ikl', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Skor Total SDGs Pekon</label>
                <input type="number" step="0.01" value={form.sdgs_skor || 0} onChange={(e) => updateField('sdgs_skor', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="text-xs font-bold text-slate-700">Nilai Skor 18 Tujuan SDGs Pekon</div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {sdgsList.map((g, idx) => (
                  <div key={g.no} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700 truncate">{g.no}. {g.name}</span>
                    <input
                      type="number"
                      step="0.1"
                      value={g.score}
                      onChange={(e) => {
                        const next = [...sdgsList];
                        next[idx] = { ...g, score: Number(e.target.value) };
                        updateField('sdgs_details', next);
                      }}
                      className="w-20 px-2 py-1 rounded-lg border border-slate-200 text-xs text-right bg-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: MODULES & SHOLAT */}
        {tab === 'modules' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2 mb-4">Aktif / Nonaktifkan Widget Halaman Depan</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  ['show_ticker', 'Running Text (Sekilas Info)'],
                  ['show_sambutan', 'Sambutan Peratin'],
                  ['show_stats', 'Kartu Statistik Penduduk'],
                  ['show_layanan', 'Widget Layanan Mandiri'],
                  ['show_prayer_times', 'Widget Jadwal Sholat'],
                  ['show_map', 'Widget Peta Mini Lokasi Kantor'],
                  ['show_polling', 'Widget Polling / Survei Warga'],
                  ['show_officials', 'Carousel Aparatur Pemerintah'],
                  ['show_apbp', 'Ringkasan Transparansi APBP'],
                  ['show_lapak', 'Preview Lapak UMKM Pekon'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                    <span className="text-xs font-bold text-slate-800">{label}</span>
                    <input
                      type="checkbox"
                      checked={modules[key] !== false}
                      onChange={(e) => updateModule(key, e.target.checked)}
                      className="w-4 h-4 accent-teal-700"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">Pengaturan Jadwal Sholat Otomatis (API Kemenag RI)</h3>
                  <p className="text-xs text-slate-500">Jadwal sholat otomatis mengikuti tanggal harian & wilayah kabupaten/kota atau koordinat pekon</p>
                </div>
                <button
                  type="button"
                  disabled={syncingPrayer}
                  onClick={() => syncPrayerNow()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold self-start"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingPrayer ? 'animate-spin' : ''}`} />
                  {syncingPrayer ? 'Menyinkronkan...' : 'Sinkronkan Jadwal Sekarang'}
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mode Jadwal Sholat</label>
                  <select
                    value={prayerConfig.mode || 'auto'}
                    onChange={(e) => {
                      const nextMode = e.target.value;
                      updateField('prayer_config', { ...prayerConfig, mode: nextMode });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="auto">Otomatis API Wilayah (Kemenag RI / Koordinat)</option>
                    <option value="manual">Manual (Input Sendiri)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Wilayah Terpilih Saat Ini</label>
                  <input
                    type="text"
                    readOnly
                    value={`${prayerConfig.city_name || 'Otomatis Koordinat'} (ID: ${prayerConfig.city_id || '-'})`}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50 text-slate-700"
                  />
                </div>
              </div>

              {prayerConfig.mode !== 'manual' ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={cityQuery}
                        onChange={(e) => setCityQuery(e.target.value)}
                        placeholder="Cari Kabupaten/Kota Indonesia (misal: Pesisir Barat, Lampung Barat)..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={searchCities}
                      className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                    >
                      Cari Wilayah API
                    </button>
                  </div>

                  {cityResults.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {cityResults.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setCityResults([]);
                            syncPrayerNow({ mode: 'auto', city_id: String(c.id), city_name: c.lokasi });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white border border-teal-300 hover:bg-teal-50 text-xs font-bold text-teal-800"
                        >
                          Pilih: {c.lokasi} (ID {c.id})
                        </button>
                      ))}
                    </div>
                  )}

                  {livePrayer && (
                    <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
                      <div className="flex flex-wrap justify-between text-[11px] text-slate-500">
                        <span>Sumber: <b className="text-teal-700">{livePrayer.source}</b></span>
                        <span>{livePrayer.location} • {livePrayer.tanggal_label || livePrayer.date}</span>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                        {[
                          ['Imsak', livePrayer.imsak],
                          ['Subuh', livePrayer.subuh],
                          ['Dzuhur', livePrayer.dzuhur],
                          ['Ashar', livePrayer.ashar],
                          ['Maghrib', livePrayer.maghrib],
                          ['Isya', livePrayer.isya],
                        ].map(([k, v]) => (
                          <div key={k} className="bg-teal-50 rounded-lg py-1.5 px-1">
                            <div className="text-[10px] text-teal-700 font-bold">{k}</div>
                            <div className="text-xs font-extrabold text-slate-900">{v || '-'}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="col-span-2 sm:col-span-3 lg:col-span-1">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Wilayah</label>
                    <input type="text" value={prayer.location || ''} onChange={(e) => updatePrayer('location', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                  </div>
                  {['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'].map((w) => (
                    <div key={w}>
                      <label className="block text-xs font-bold text-slate-700 mb-1 capitalize">{w}</label>
                      <input type="text" value={prayer[w] || ''} onChange={(e) => updatePrayer(w, e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kop Surat Kota/Kabupaten (untuk Cetak Surat)</label>
                <input type="text" value={form.kop_surat_kota || ''} onChange={(e) => updateField('kop_surat_kota', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Format Penomoran Surat</label>
                <input type="text" value={form.format_nomor_surat || ''} onChange={(e) => updateField('format_nomor_surat', e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono" />
              </div>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
