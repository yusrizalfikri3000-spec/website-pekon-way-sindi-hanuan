import { useEffect, useState } from 'react';
import { Camera, Compass, Edit2, ShoppingBag, Trash2 } from 'lucide-react';
import { apiRequest, formatRupiah } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { ImageUploadField, StatusToast } from '../../components/AdminHelpers';

export function AdminPotensiPage() {
  const { refreshSite } = useSite();
  const [tab, setTab] = useState('places');
  const [places, setPlaces] = useState([]);
  const [lapak, setLapak] = useState([]);
  const [toast, setToast] = useState({ message: '', error: '' });

  const emptyPlace = { id: null, name: '', category: 'wisata', description: '', address: '', lat: -5.0683, lng: 103.925, ticket_info: '', open_hours: '', image_url: '/uploads/defaults/news-wisata.svg', is_published: 1 };
  const [placeForm, setPlaceForm] = useState(emptyPlace);

  const emptyLapak = { id: null, product_name: '', seller_name: '', seller_phone: '628', price: 0, unit: 'pcs', category: 'Kuliner & Hasil Bumi', description: '', image_url: '/uploads/defaults/umkm-sample.svg', is_available: 1 };
  const [lapakForm, setLapakForm] = useState(emptyLapak);

  const load = async () => {
    const [p, l] = await Promise.all([apiRequest('/api/admin/places'), apiRequest('/api/admin/lapak')]);
    setPlaces(p.items || []);
    setLapak(l.items || []);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const savePlace = async (e) => {
    e.preventDefault();
    if (placeForm.id) await apiRequest(`/api/admin/places/${placeForm.id}`, { method: 'PUT', body: JSON.stringify(placeForm) });
    else await apiRequest('/api/admin/places', { method: 'POST', body: JSON.stringify(placeForm) });
    setPlaceForm(emptyPlace);
    await load();
    await refreshSite();
    setToast({ message: 'Lokasi peta & wisata disimpan.', error: '' });
  };

  const delPlace = async (id) => {
    await apiRequest(`/api/admin/places/${id}`, { method: 'DELETE' });
    await load();
    await refreshSite();
  };

  const saveLapak = async (e) => {
    e.preventDefault();
    if (lapakForm.id) await apiRequest(`/api/admin/lapak/${lapakForm.id}`, { method: 'PUT', body: JSON.stringify(lapakForm) });
    else await apiRequest('/api/admin/lapak', { method: 'POST', body: JSON.stringify(lapakForm) });
    setLapakForm(emptyLapak);
    await load();
    await refreshSite();
    setToast({ message: 'Produk Lapak UMKM disimpan.', error: '' });
  };

  const delLapak = async (id) => {
    await apiRequest(`/api/admin/lapak/${id}`, { method: 'DELETE' });
    await load();
    await refreshSite();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Peta Wisata & Lapak UMKM Pekon</h1>
          <p className="text-sm text-slate-500">Kelola titik peta interaktif, destinasi wisata, fasilitas umum, dan produk UMKM warga</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setTab('places')} className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${tab === 'places' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200'}`}>
            <Compass className="w-4 h-4" /> Peta & Wisata ({places.length})
          </button>
          <button type="button" onClick={() => setTab('lapak')} className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${tab === 'lapak' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200'}`}>
            <ShoppingBag className="w-4 h-4" /> Lapak UMKM ({lapak.length})
          </button>
        </div>
      </div>

      <StatusToast message={toast.message} error={toast.error} onClose={() => setToast({ message: '', error: '' })} />

      {tab === 'places' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={savePlace} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
            <h3 className="font-extrabold text-slate-900">{placeForm.id ? 'Edit Lokasi' : 'Tambah Titik Lokasi / Wisata'}</h3>
            <input type="text" required placeholder="Nama Tempat / Wisata *" value={placeForm.name} onChange={(e) => setPlaceForm({ ...placeForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <select value={placeForm.category} onChange={(e) => setPlaceForm({ ...placeForm, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
              <option value="wisata">Pariwisata Pekon</option>
              <option value="kantor">Kantor Pekon</option>
              <option value="kesehatan">Kesehatan</option>
              <option value="pendidikan">Pendidikan</option>
              <option value="ibadah">Tempat Ibadah</option>
              <option value="umkm">Sentra UMKM</option>
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" step="0.0001" required placeholder="Latitude" value={placeForm.lat} onChange={(e) => setPlaceForm({ ...placeForm, lat: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              <input type="number" step="0.0001" required placeholder="Longitude" value={placeForm.lng} onChange={(e) => setPlaceForm({ ...placeForm, lng: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <input type="text" placeholder="Alamat / Lokasi Pemangku" value={placeForm.address} onChange={(e) => setPlaceForm({ ...placeForm, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="Info Tiket" value={placeForm.ticket_info} onChange={(e) => setPlaceForm({ ...placeForm, ticket_info: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              <input type="text" placeholder="Jam Buka" value={placeForm.open_hours} onChange={(e) => setPlaceForm({ ...placeForm, open_hours: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <ImageUploadField label="Foto Lokasi" value={placeForm.image_url} onChange={(v) => setPlaceForm({ ...placeForm, image_url: v })} />
            <textarea rows={2} placeholder="Deskripsi singkat" value={placeForm.description} onChange={(e) => setPlaceForm({ ...placeForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">Simpan</button>
              {placeForm.id && <button type="button" onClick={() => setPlaceForm(emptyPlace)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {places.map((p) => (
              <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase text-amber-700">{p.category}</div>
                  <div className="font-bold text-sm text-slate-900">{p.name}</div>
                  <div className="text-xs text-slate-500">Koordinat: {p.lat}, {p.lng}</div>
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setPlaceForm(p)} className="p-2 rounded-lg bg-slate-100 text-slate-700"><Edit2 className="w-4 h-4" /></button>
                  <button type="button" onClick={() => delPlace(p.id)} className="p-2 rounded-lg bg-rose-50 text-rose-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'lapak' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={saveLapak} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
            <h3 className="font-extrabold text-slate-900">{lapakForm.id ? 'Edit Produk UMKM' : 'Tambah Produk UMKM'}</h3>
            <input type="text" required placeholder="Nama Produk *" value={lapakForm.product_name} onChange={(e) => setLapakForm({ ...lapakForm, product_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="text" required placeholder="Nama Penjual *" value={lapakForm.seller_name} onChange={(e) => setLapakForm({ ...lapakForm, seller_name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              <input type="text" required placeholder="No. WA (628...) *" value={lapakForm.seller_phone} onChange={(e) => setLapakForm({ ...lapakForm, seller_phone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" required placeholder="Harga" value={lapakForm.price} onChange={(e) => setLapakForm({ ...lapakForm, price: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              <input type="text" placeholder="Satuan (kg/pcs)" value={lapakForm.unit} onChange={(e) => setLapakForm({ ...lapakForm, unit: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              <input type="text" placeholder="Kategori" value={lapakForm.category} onChange={(e) => setLapakForm({ ...lapakForm, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <ImageUploadField label="Foto Produk" value={lapakForm.image_url} onChange={(v) => setLapakForm({ ...lapakForm, image_url: v })} />
            <textarea rows={2} placeholder="Deskripsi produk" value={lapakForm.description} onChange={(e) => setLapakForm({ ...lapakForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">Simpan</button>
              {lapakForm.id && <button type="button" onClick={() => setLapakForm(emptyLapak)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {lapak.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img src={item.image_url || '/uploads/defaults/umkm-sample.svg'} alt="" className="w-14 h-12 rounded-lg object-cover" />
                  <div>
                    <div className="font-bold text-sm text-slate-900">{item.product_name}</div>
                    <div className="text-xs text-slate-500">{formatRupiah(item.price)} / {item.unit} • {item.seller_name}</div>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setLapakForm(item)} className="p-2 rounded-lg bg-slate-100 text-slate-700"><Edit2 className="w-4 h-4" /></button>
                  <button type="button" onClick={() => delLapak(item.id)} className="p-2 rounded-lg bg-rose-50 text-rose-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminGaleriPage() {
  const { refreshSite } = useSite();
  const [albums, setAlbums] = useState([]);
  const [albumForm, setAlbumForm] = useState({ title: '', description: '', cover_url: '/uploads/defaults/news-wisata.svg', event_date: '2026-12-01' });
  const [photoForm, setPhotoForm] = useState({ album_id: '', caption: '', image_url: '' });
  const [toast, setToast] = useState({ message: '', error: '' });

  const load = async () => {
    const res = await apiRequest('/api/admin/gallery/albums');
    const list = res.items || [];
    setAlbums(list);
    if (list[0] && !photoForm.album_id) {
      setPhotoForm((p) => ({ ...p, album_id: String(list[0].id) }));
    }
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const createAlbum = async (e) => {
    e.preventDefault();
    await apiRequest('/api/admin/gallery/albums', { method: 'POST', body: JSON.stringify(albumForm) });
    setAlbumForm({ title: '', description: '', cover_url: '/uploads/defaults/news-wisata.svg', event_date: '2026-12-01' });
    await load();
    await refreshSite();
    setToast({ message: 'Album galeri ditambahkan.', error: '' });
  };

  const addPhoto = async (e) => {
    e.preventDefault();
    if (!photoForm.image_url) return;
    await apiRequest('/api/admin/gallery/photos', { method: 'POST', body: JSON.stringify(photoForm) });
    setPhotoForm((p) => ({ ...p, caption: '', image_url: '' }));
    await load();
    setToast({ message: 'Foto berhasil ditambahkan ke album.', error: '' });
  };

  const delAlbum = async (id) => {
    if (!confirm('Hapus album beserta seluruh fotonya?')) return;
    await apiRequest(`/api/admin/gallery/albums/${id}`, { method: 'DELETE' });
    await load();
    await refreshSite();
  };

  const delPhoto = async (id) => {
    await apiRequest(`/api/admin/gallery/photos/${id}`, { method: 'DELETE' });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Album Galeri Foto</h1>
        <p className="text-sm text-slate-500">Buat album dokumentasi dan unggah foto kegiatan pekon</p>
      </div>
      <StatusToast message={toast.message} error={toast.error} onClose={() => setToast({ message: '', error: '' })} />

      <div className="grid md:grid-cols-2 gap-6">
        <form onSubmit={createAlbum} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h3 className="font-extrabold text-slate-900 flex items-center gap-2"><Camera className="w-4 h-4 text-teal-700" /> Buat Album Baru</h3>
          <input type="text" required placeholder="Judul Album *" value={albumForm.title} onChange={(e) => setAlbumForm({ ...albumForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input type="date" value={albumForm.event_date} onChange={(e) => setAlbumForm({ ...albumForm, event_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <ImageUploadField label="Cover Album" value={albumForm.cover_url} onChange={(v) => setAlbumForm({ ...albumForm, cover_url: v })} />
          <textarea rows={2} placeholder="Deskripsi album" value={albumForm.description} onChange={(e) => setAlbumForm({ ...albumForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">Buat Album</button>
        </form>

        <form onSubmit={addPhoto} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h3 className="font-extrabold text-slate-900">Tambah Foto ke Album</h3>
          <select value={photoForm.album_id} onChange={(e) => setPhotoForm({ ...photoForm, album_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white" required>
            {albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
          <input type="text" placeholder="Keterangan Foto" value={photoForm.caption} onChange={(e) => setPhotoForm({ ...photoForm, caption: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <ImageUploadField label="Pilih / Upload Foto *" value={photoForm.image_url} onChange={(v) => setPhotoForm({ ...photoForm, image_url: v })} />
          <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">Tambahkan Foto</button>
        </form>
      </div>

      <div className="space-y-4">
        {albums.map((album) => (
          <div key={album.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900">{album.title}</h4>
                <p className="text-xs text-slate-500">{album.photos?.length || 0} foto</p>
              </div>
              <button type="button" onClick={() => delAlbum(album.id)} className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold">Hapus Album</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(album.photos || []).map((p) => (
                <div key={p.id} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-video">
                  <img src={p.image_url} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => delPhoto(p.id)}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-600 text-white opacity-90 hover:opacity-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
