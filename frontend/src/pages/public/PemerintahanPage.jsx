import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, Network, Phone, Users } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useSite } from '../../context/SiteContext';

export default function PemerintahanPage() {
  const { settings } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'pemerintah';
  const [officials, setOfficials] = useState([]);

  useEffect(() => {
    apiRequest('/api/public/officials').then((res) => setOfficials(res.items || [])).catch(() => {});
  }, []);

  const pemerintah = officials.filter((o) => o.group_type === 'pemerintah');
  const pemangku = officials.filter((o) => o.group_type === 'pemangku');
  const lhp = officials.filter((o) => o.group_type === 'lhp');

  const tabs = [
    { id: 'pemerintah', label: 'Pemerintah Pekon', icon: Building2 },
    { id: 'sotk', label: 'Struktur Organisasi (SOTK)', icon: Network },
    { id: 'lhp', label: 'LHP (Badan Permusyawaratan)', icon: Users },
  ];

  const renderCards = (list) => (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {list.map((off) => (
        <div key={off.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex gap-4 items-start">
          <img
            src={off.photo_url || '/uploads/defaults/avatar-staff.svg'}
            alt={off.name}
            className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-slate-100"
          />
          <div className="min-w-0 space-y-1">
            <span className="inline-block px-2 py-0.5 rounded bg-teal-50 text-teal-700 text-[11px] font-bold">
              {off.position}
            </span>
            <h3 className="font-extrabold text-slate-900 text-base">{off.name}</h3>
            {off.nip_niap && <p className="text-xs text-slate-500">{off.nip_niap}</p>}
            {off.bio && <p className="text-xs text-slate-600 line-clamp-3 pt-1">{off.bio}</p>}
            {off.phone && (
              <p className="text-xs text-slate-500 inline-flex items-center gap-1 pt-1">
                <Phone className="w-3 h-3" /> {off.phone}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-slate-900 to-teal-800 rounded-3xl p-8 text-white">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-300">Tata Kelola Pemerintahan</span>
        <h1 className="text-3xl font-extrabold mt-1">Pemerintahan {settings.pekon_name}</h1>
        <p className="text-sm text-slate-200 mt-1">Susunan Peratin, Perangkat Pekon, Kepala Pemangku, dan Lembaga Himpun Pemekonan (LHP)</p>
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

      {activeTab === 'pemerintah' && (
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900">Peratin & Perangkat Sekretariat Pekon</h2>
            {renderCards(pemerintah)}
          </div>
          {pemangku.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-slate-900">Pelaksana Kewilayahan (Kepala {settings.hamlet_title || 'Pemangku'})</h2>
              {renderCards(pemangku)}
            </div>
          )}
        </div>
      )}

      {activeTab === 'sotk' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-8">
          <div className="text-center">
            <h2 className="text-xl font-extrabold text-slate-900">Bagan Struktur Organisasi dan Tata Kerja (SOTK)</h2>
            <p className="text-sm text-slate-500">{settings.pekon_name}, Kec. {settings.kecamatan}</p>
          </div>

          {/* Visual Org Chart */}
          <div className="flex flex-col items-center space-y-6">
            {pemerintah[0] && (
              <div className="bg-pekon-primary text-white rounded-2xl px-6 py-4 text-center shadow-lg max-w-xs w-full">
                <div className="text-xs uppercase font-bold text-teal-100">{pemerintah[0].position}</div>
                <div className="font-extrabold text-base mt-1">{pemerintah[0].name}</div>
              </div>
            )}
            <div className="w-0.5 h-6 bg-slate-300" />
            {pemerintah[1] && (
              <div className="bg-sky-700 text-white rounded-2xl px-6 py-3.5 text-center shadow max-w-xs w-full">
                <div className="text-xs uppercase font-bold text-sky-100">{pemerintah[1].position}</div>
                <div className="font-extrabold text-sm mt-1">{pemerintah[1].name}</div>
              </div>
            )}
            <div className="w-full grid sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {pemerintah.slice(2).map((p) => (
                <div key={p.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                  <div className="text-xs font-bold text-pekon-primary">{p.position}</div>
                  <div className="font-bold text-slate-900 text-sm mt-1">{p.name}</div>
                </div>
              ))}
            </div>
            {pemangku.length > 0 && (
              <div className="w-full pt-4 border-t border-slate-200">
                <h4 className="text-center font-bold text-sm text-slate-600 mb-3">Unsur Kewilayahan (Kepala {settings.hamlet_title})</h4>
                <div className="grid sm:grid-cols-3 gap-3">
                  {pemangku.map((p) => (
                    <div key={p.id} className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
                      <div className="text-xs font-bold text-amber-800">{p.position}</div>
                      <div className="font-bold text-slate-900 text-sm mt-0.5">{p.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'lhp' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-extrabold text-slate-900">Lembaga Himpun Pemekonan (LHP)</h2>
            <p className="text-sm text-slate-600 mt-1">
              LHP merupakan mitra sejajar Peratin dalam menampung aspirasi warga, membahas rancangan Peraturan Pekon, serta mengawasi kinerja pemerintahan pekon.
            </p>
          </div>
          {renderCards(lhp)}
        </div>
      )}
    </div>
  );
}
