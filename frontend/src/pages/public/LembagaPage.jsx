import { useEffect, useState } from 'react';
import { Users, Shield, CheckSquare } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useSite } from '../../context/SiteContext';

export default function LembagaPage() {
  const { settings } = useSite();
  const [items, setItems] = useState([]);

  useEffect(() => {
    apiRequest('/api/public/institutions').then((res) => setItems(res.items || [])).catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-teal-800 to-emerald-800 rounded-3xl p-8 text-white">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">Partisipasi Masyarakat</span>
        <h1 className="text-3xl font-extrabold mt-1">Lembaga Masyarakat {settings.pekon_name}</h1>
        <p className="text-sm text-emerald-100 mt-1">Sinergi LHP, TP PKK, Karang Taruna, LINMAS, dan LPMP dalam membangun pekon</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {items.map((inst) => (
          <div key={inst.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-md bg-teal-50 text-teal-700 text-xs font-bold">
                  {inst.short_name || 'Lembaga'}
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 mt-1">{inst.name}</h2>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-slate-500">Anggota</div>
                <div className="font-extrabold text-slate-900 flex items-center gap-1 justify-end">
                  <Users className="w-4 h-4 text-pekon-primary" /> {inst.member_count}
                </div>
              </div>
            </div>

            <div className="text-xs font-semibold text-slate-700 flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl">
              <Shield className="w-4 h-4 text-pekon-primary" />
              Ketua / Pimpinan: <span className="text-slate-900 font-bold">{inst.leader_name || '-'}</span>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">{inst.description}</p>

            {inst.programs && (
              <div className="pt-2 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                  <CheckSquare className="w-4 h-4 text-pekon-primary" /> Program & Kegiatan Utama:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {inst.programs.split(',').map((prog, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                      {prog.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
