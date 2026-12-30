import { useEffect, useState } from 'react';
import { Compass, MapPin, Clock, Ticket } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { PekonMap } from '../../components/Charts';

export default function PetaWisataPage() {
  const { settings } = useSite();
  const [places, setPlaces] = useState([]);
  const [filter, setFilter] = useState('semua');

  useEffect(() => {
    apiRequest('/api/public/places').then((res) => setPlaces(res.items || [])).catch(() => {});
  }, []);

  const filtered = filter === 'semua' ? places : places.filter((p) => p.category === filter);

  const categories = [
    { id: 'semua', label: 'Semua Lokasi' },
    { id: 'wisata', label: 'Pariwisata Pekon' },
    { id: 'kantor', label: 'Kantor Pekon' },
    { id: 'kesehatan', label: 'Kesehatan' },
    { id: 'pendidikan', label: 'Pendidikan' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-emerald-800 to-teal-800 rounded-3xl p-8 text-white">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">Potensi Wilayah & SIG</span>
        <h1 className="text-3xl font-extrabold mt-1">Peta Wilayah & Pariwisata {settings.pekon_name}</h1>
        <p className="text-sm text-emerald-100 mt-1">Jelajahi fasilitas publik serta pesona wisata alam Air Terjun Way Detum, Goa Matu, dan Sungai Way Hanuan</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setFilter(c.id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
              filter === c.id ? 'bg-pekon-primary text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <PekonMap
          center={[Number(settings.map_lat) || -5.0683, Number(settings.map_lng) || 103.925]}
          zoom={Number(settings.map_zoom) || 14}
          places={filtered}
          height="420px"
        />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
            <img
              src={p.image_url || '/uploads/defaults/news-wisata.svg'}
              alt={p.name}
              className="aspect-video w-full object-cover"
            />
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <span className="inline-block px-2.5 py-0.5 rounded bg-amber-50 text-amber-800 text-xs font-bold uppercase">
                  {p.category}
                </span>
                <h3 className="font-extrabold text-slate-900 text-lg">{p.name}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{p.description}</p>
              </div>
              <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                {p.address && (
                  <div className="flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-pekon-primary shrink-0 mt-0.5" />
                    <span>{p.address}</span>
                  </div>
                )}
                {p.open_hours && (
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-pekon-primary shrink-0" />
                    <span>{p.open_hours}</span>
                  </div>
                )}
                {p.ticket_info && (
                  <div className="flex items-center gap-1.5">
                    <Ticket className="w-3.5 h-3.5 text-pekon-primary shrink-0" />
                    <span>{p.ticket_info}</span>
                  </div>
                )}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-pekon-primary font-bold pt-1 hover:underline"
                >
                  <Compass className="w-3.5 h-3.5" /> Petunjuk Arah Google Maps
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
