import { useSearchParams } from 'react-router-dom';
import { Award, Compass, Landmark, Target, CheckCircle2 } from 'lucide-react';
import { useSite } from '../../context/SiteContext';

export default function ProfilPage() {
  const { settings } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'sejarah';

  const misi = Array.isArray(settings.profil_misi) ? settings.profil_misi : [];
  const sdgsDetails = Array.isArray(settings.sdgs_details) ? settings.sdgs_details : [];

  const tabs = [
    { id: 'sejarah', label: 'Sejarah & Geografis', icon: Landmark },
    { id: 'visi-misi', label: 'Visi & Misi', icon: Target },
    { id: 'idm', label: 'Status IDM', icon: Award },
    { id: 'sdgs', label: 'SDGs Pekon', icon: Compass },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-teal-800 to-sky-800 rounded-3xl p-8 text-white">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-200">Profil Wilayah</span>
        <h1 className="text-3xl font-extrabold mt-1">{settings.pekon_name || 'Pekon Way Sindi Hanuan'}</h1>
        <p className="text-sm text-teal-100 mt-1">
          Kecamatan {settings.kecamatan}, Kabupaten {settings.kabupaten}, Provinsi {settings.provinsi}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSearchParams({ tab: t.id })}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
                active ? 'bg-pekon-primary text-white shadow' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'sejarah' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900">Sejarah & Gambaran Umum Pekon</h2>
            <div className="text-slate-600 leading-relaxed whitespace-pre-line text-sm sm:text-base">
              {settings.profil_sejarah}
            </div>
          </div>
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit">
            <h3 className="font-extrabold text-slate-900 text-lg">Informasi Geografis</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <dt className="text-slate-500">Kode Pekon</dt>
                <dd className="font-bold text-slate-900">{settings.kode_pekon}</dd>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <dt className="text-slate-500">Kode Pos</dt>
                <dd className="font-bold text-slate-900">{settings.kode_pos}</dd>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <dt className="text-slate-500">Luas Wilayah</dt>
                <dd className="font-bold text-slate-900">{settings.luas_wilayah}</dd>
              </div>
              <div className="py-2 border-b border-slate-100">
                <dt className="text-slate-500 text-xs">Batas Utara</dt>
                <dd className="font-semibold text-slate-800">{settings.batas_utara}</dd>
              </div>
              <div className="py-2 border-b border-slate-100">
                <dt className="text-slate-500 text-xs">Batas Selatan</dt>
                <dd className="font-semibold text-slate-800">{settings.batas_selatan}</dd>
              </div>
              <div className="py-2 border-b border-slate-100">
                <dt className="text-slate-500 text-xs">Batas Timur</dt>
                <dd className="font-semibold text-slate-800">{settings.batas_timur}</dd>
              </div>
              <div className="py-2">
                <dt className="text-slate-500 text-xs">Batas Barat</dt>
                <dd className="font-semibold text-slate-800">{settings.batas_barat}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {activeTab === 'visi-misi' && (
        <div className="grid md:grid-cols-12 gap-6">
          <div className="md:col-span-5 bg-gradient-to-br from-teal-700 to-teal-900 text-white rounded-2xl p-6 sm:p-8 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-200">Visi Pemerintah Pekon</span>
            <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">"{settings.profil_visi}"</h2>
          </div>
          <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4">
            <h3 className="text-xl font-extrabold text-slate-900">Misi Pembangunan Pekon</h3>
            <ul className="space-y-3">
              {misi.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <CheckCircle2 className="w-5 h-5 text-pekon-primary shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-700 leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {activeTab === 'idm' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs text-slate-500">Tahun Penilaian</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">{settings.idm_tahun}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs text-slate-500">Skor IDM Pekon</div>
              <div className="text-2xl font-extrabold text-pekon-primary mt-1">{settings.idm_skor}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs text-slate-500">Status IDM Saat Ini</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1">{settings.idm_status}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs text-slate-500">Target Status Berikutnya</div>
              <div className="text-2xl font-extrabold text-amber-600 mt-1">{settings.idm_target_status}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <h3 className="text-lg font-extrabold text-slate-900">Komponen Indeks Desa Membangun (IDM)</h3>
            {[
              { label: 'Indeks Ketahanan Sosial (IKS)', val: Number(settings.idm_iks) || 0, color: '#0f766e' },
              { label: 'Indeks Ketahanan Ekonomi (IKE)', val: Number(settings.idm_ike) || 0, color: '#0284c7' },
              { label: 'Indeks Ketahanan Lingkungan / Ekologi (IKL)', val: Number(settings.idm_ikl) || 0, color: '#d97706' },
            ].map((c) => (
              <div key={c.label} className="space-y-1.5">
                <div className="flex justify-between text-sm font-semibold">
                  <span className="text-slate-700">{c.label}</span>
                  <span className="text-slate-900">{c.val.toFixed(4)}</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, c.val * 100)}%`, backgroundColor: c.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'sdgs' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Capaian SDGs Pekon</h2>
              <p className="text-sm text-slate-500">18 Tujuan Pembangunan Berkelanjutan {settings.pekon_name}</p>
            </div>
            <div className="px-5 py-3 rounded-2xl bg-teal-50 border border-teal-200 text-center">
              <div className="text-xs font-semibold text-teal-700">Skor Total SDGs</div>
              <div className="text-2xl font-extrabold text-teal-900">{settings.sdgs_skor} / 100</div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sdgsDetails.map((goal) => (
              <div key={goal.no} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-xs font-bold">Tujuan #{goal.no}</span>
                  <span className="text-sm font-extrabold text-pekon-primary">{goal.score}%</span>
                </div>
                <h4 className="font-bold text-slate-800 text-sm">{goal.name}</h4>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-pekon-primary rounded-full" style={{ width: `${Math.min(100, goal.score)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
