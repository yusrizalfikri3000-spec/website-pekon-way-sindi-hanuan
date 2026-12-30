import { useEffect, useState } from 'react';
import { Edit2, Megaphone, Newspaper, Plus, Trash2 } from 'lucide-react';
import { apiRequest, formatDateId } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { ImageUploadField, StatusToast } from '../../components/AdminHelpers';

export default function AdminBeritaPage() {
  const { refreshSite } = useSite();
  const [tab, setTab] = useState('articles');
  const [articles, setArticles] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [toast, setToast] = useState({ message: '', error: '' });

  const emptyArt = { id: null, title: '', category: 'Berita Pekon', excerpt: '', content: '', image_url: '/uploads/defaults/news-blt.svg', author_name: 'Admin Pekon', is_featured: 0, is_published: 1 };
  const [artForm, setArtForm] = useState(emptyArt);
  const [showArtForm, setShowArtForm] = useState(false);

  const emptyAnn = { id: null, title: '', content: '', link_url: '/berita', is_active: 1, sort_order: 1 };
  const [annForm, setAnnForm] = useState(emptyAnn);

  const loadData = async () => {
    const [a, n] = await Promise.all([
      apiRequest('/api/admin/articles'),
      apiRequest('/api/admin/announcements'),
    ]);
    setArticles(a.items || []);
    setAnnouncements(n.items || []);
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const saveArticle = async (e) => {
    e.preventDefault();
    try {
      if (artForm.id) {
        await apiRequest(`/api/admin/articles/${artForm.id}`, { method: 'PUT', body: JSON.stringify(artForm) });
      } else {
        await apiRequest('/api/admin/articles', { method: 'POST', body: JSON.stringify(artForm) });
      }
      setShowArtForm(false);
      setArtForm(emptyArt);
      await loadData();
      await refreshSite();
      setToast({ message: 'Berita berhasil disimpan.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  const deleteArticle = async (id) => {
    if (!confirm('Hapus berita ini?')) return;
    await apiRequest(`/api/admin/articles/${id}`, { method: 'DELETE' });
    await loadData();
    await refreshSite();
    setToast({ message: 'Berita dihapus.', error: '' });
  };

  const saveAnnouncement = async (e) => {
    e.preventDefault();
    try {
      if (annForm.id) {
        await apiRequest(`/api/admin/announcements/${annForm.id}`, { method: 'PUT', body: JSON.stringify(annForm) });
      } else {
        await apiRequest('/api/admin/announcements', { method: 'POST', body: JSON.stringify(annForm) });
      }
      setAnnForm(emptyAnn);
      await loadData();
      await refreshSite();
      setToast({ message: 'Sekilas info berhasil disimpan.', error: '' });
    } catch (err) {
      setToast({ message: '', error: err.message });
    }
  };

  const deleteAnnouncement = async (id) => {
    await apiRequest(`/api/admin/announcements/${id}`, { method: 'DELETE' });
    await loadData();
    await refreshSite();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Berita, Artikel & Sekilas Info</h1>
          <p className="text-sm text-slate-500">Kelola publikasi berita pekon, slider halaman utama, dan running text</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setTab('articles')} className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${tab === 'articles' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>
            <Newspaper className="w-4 h-4" /> Berita ({articles.length})
          </button>
          <button type="button" onClick={() => setTab('ticker')} className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${tab === 'ticker' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>
            <Megaphone className="w-4 h-4" /> Sekilas Info ({announcements.length})
          </button>
        </div>
      </div>

      <StatusToast message={toast.message} error={toast.error} onClose={() => setToast({ message: '', error: '' })} />

      {tab === 'articles' && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              setArtForm(emptyArt);
              setShowArtForm(!showArtForm);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" /> {showArtForm ? 'Tutup Form' : 'Tulis Berita Baru'}
          </button>

          {showArtForm && (
            <form onSubmit={saveArticle} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-extrabold text-slate-900">{artForm.id ? 'Edit Berita' : 'Tambah Berita Baru'}</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Judul Berita *</label>
                  <input type="text" required value={artForm.title} onChange={(e) => setArtForm({ ...artForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                  <select value={artForm.category} onChange={(e) => setArtForm({ ...artForm, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                    <option>Berita Pekon</option>
                    <option>Pengumuman</option>
                    <option>Kegiatan</option>
                    <option>Pembangunan</option>
                    <option>Artikel</option>
                  </select>
                </div>
              </div>
              <ImageUploadField label="Gambar Sampul Berita" value={artForm.image_url} onChange={(v) => setArtForm({ ...artForm, image_url: v })} />
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Ringkasan Singkat (Opsional)</label>
                <input type="text" value={artForm.excerpt} onChange={(e) => setArtForm({ ...artForm, excerpt: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Isi Lengkap Berita *</label>
                <textarea rows={6} required value={artForm.content} onChange={(e) => setArtForm({ ...artForm, content: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 text-xs font-bold">
                  <input type="checkbox" checked={!!artForm.is_featured} onChange={(e) => setArtForm({ ...artForm, is_featured: e.target.checked ? 1 : 0 })} />
                  Tampilkan di Slider Utama
                </label>
                <label className="flex items-center gap-2 text-xs font-bold">
                  <input type="checkbox" checked={!!artForm.is_published} onChange={(e) => setArtForm({ ...artForm, is_published: e.target.checked ? 1 : 0 })} />
                  Publikasikan (Tayang)
                </label>
              </div>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-bold">
                Simpan Berita
              </button>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="divide-y divide-slate-100">
              {articles.map((art) => (
                <div key={art.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={art.image_url || '/uploads/defaults/news-blt.svg'} alt="" className="w-16 h-12 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-sm truncate">{art.title}</div>
                      <div className="text-xs text-slate-500">
                        {art.category} • {formatDateId(art.published_at)} • {art.views} views
                        {art.is_featured ? ' • ★ Slider' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setArtForm(art);
                        setShowArtForm(true);
                      }}
                      className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => deleteArticle(art.id)} className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'ticker' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={saveAnnouncement} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
            <h3 className="font-extrabold text-slate-900">{annForm.id ? 'Edit Sekilas Info' : 'Tambah Sekilas Info'}</h3>
            <input type="text" required placeholder="Judul Singkat (misal: Pengumuman)" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <textarea rows={3} required placeholder="Isi teks berjalan..." value={annForm.content} onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <input type="text" placeholder="Link tujuan (misal: /layanan)" value={annForm.link_url} onChange={(e) => setAnnForm({ ...annForm, link_url: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">Simpan</button>
              {annForm.id && (
                <button type="button" onClick={() => setAnnForm(emptyAnn)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold">Batal</button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {announcements.map((a) => (
              <div key={a.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-slate-900">{a.title}</div>
                  <div className="text-xs text-slate-600">{a.content}</div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button type="button" onClick={() => setAnnForm(a)} className="p-2 rounded-lg bg-slate-100 text-slate-700"><Edit2 className="w-4 h-4" /></button>
                  <button type="button" onClick={() => deleteAnnouncement(a.id)} className="p-2 rounded-lg bg-rose-50 text-rose-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
