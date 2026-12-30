import { useEffect, useState } from 'react';
import { Camera, Search, ShoppingBag, X } from 'lucide-react';
import { apiRequest, formatDateId, formatRupiah } from '../../lib/api';

export function LapakPage() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');

  useEffect(() => {
    apiRequest(`/api/public/lapak?q=${encodeURIComponent(q)}`)
      .then((res) => setItems(res.items || []))
      .catch(() => {});
  }, [q]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-amber-700 to-teal-800 rounded-3xl p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-200">Ekonomi Kreatif & BUMPekon</span>
          <h1 className="text-3xl font-extrabold mt-1 flex items-center gap-2">
            <ShoppingBag className="w-8 h-8" /> Lapak UMKM Pekon
          </h1>
          <p className="text-sm text-amber-100 mt-1">Belanja produk asli hasil bumi dan olahan warga Pekon Way Sindi Hanuan</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari produk atau penjual..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-slate-900 text-sm"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {items.map((item) => (
          <div key={item.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
            <img src={item.image_url || '/uploads/defaults/umkm-sample.svg'} alt={item.product_name} className="aspect-[4/3] w-full object-cover" />
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[11px] font-bold">{item.category}</span>
                <h3 className="font-extrabold text-slate-900 text-base mt-1.5">{item.product_name}</h3>
                <p className="text-xs text-slate-500">Penjual: {item.seller_name}</p>
                {item.description && <p className="text-xs text-slate-600 mt-2 line-clamp-3">{item.description}</p>}
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="font-extrabold text-pekon-primary text-base">
                  {formatRupiah(item.price)} <span className="text-xs font-normal text-slate-400">/ {item.unit}</span>
                </div>
                <a
                  href={`https://wa.me/${item.seller_phone}?text=${encodeURIComponent(`Halo ${item.seller_name}, saya ingin memesan ${item.product_name} dari Lapak Pekon.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  Pesan WA
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GaleriPage() {
  const [albums, setAlbums] = useState([]);
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    apiRequest('/api/public/gallery').then((res) => setAlbums(res.albums || [])).catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-slate-900 to-teal-800 rounded-3xl p-8 text-white">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-300">Dokumentasi Visual</span>
        <h1 className="text-3xl font-extrabold mt-1 flex items-center gap-2">
          <Camera className="w-8 h-8" /> Album Galeri Pekon
        </h1>
        <p className="text-sm text-slate-200 mt-1">Kumpulan foto kegiatan pemerintahan, budaya, dan keindahan alam pekon</p>
      </div>

      <div className="space-y-8">
        {albums.map((album) => (
          <div key={album.id} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">{album.title}</h2>
                {album.description && <p className="text-sm text-slate-600 mt-0.5">{album.description}</p>}
              </div>
              {album.event_date && <span className="text-xs text-slate-500 font-medium">{formatDateId(album.event_date)}</span>}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {(album.photos || []).map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightbox(photo)}
                  className="group relative rounded-xl overflow-hidden aspect-video bg-slate-100 border border-slate-200 text-left"
                >
                  <img
                    src={photo.image_url}
                    alt={photo.caption || album.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  {photo.caption && (
                    <div className="absolute inset-x-0 bottom-0 bg-slate-950/70 text-white text-xs p-2 line-clamp-1">
                      {photo.caption}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="font-bold text-sm text-slate-800">{lightbox.caption || 'Foto Galeri'}</span>
              <button type="button" onClick={() => setLightbox(null)} className="p-1 text-slate-500 hover:text-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <img src={lightbox.image_url} alt={lightbox.caption} className="w-full max-h-[75vh] object-contain bg-slate-950" />
          </div>
        </div>
      )}
    </div>
  );
}
