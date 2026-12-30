import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Eye, Search, ArrowRight } from 'lucide-react';
import { apiRequest, formatDateId } from '../../lib/api';

export default function BeritaPage() {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState('Semua');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1 });

  useEffect(() => {
    const params = new URLSearchParams({
      category: selectedCat,
      q: query,
      page: String(page),
      limit: '9',
    });
    apiRequest(`/api/public/articles?${params.toString()}`)
      .then((res) => {
        setArticles(res.items || []);
        setCategories(['Semua', ...(res.categories || [])]);
        setPagination(res.pagination || { totalPages: 1 });
      })
      .catch(() => {});
  }, [selectedCat, query, page]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-slate-900 to-teal-800 rounded-3xl p-8 text-white">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-300">Kabar & Informasi Pekon</span>
        <h1 className="text-3xl font-extrabold mt-1">Berita & Pengumuman Pekon</h1>
        <p className="text-sm text-slate-200 mt-1">Dokumentasi kegiatan pemerintahan, pembangunan, dan pemberdayaan masyarakat</p>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCat(cat);
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                selectedCat === cat ? 'bg-pekon-primary text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari berita..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {/* Grid */}
      {articles.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          Belum ada berita yang sesuai filter pencarian.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((art) => (
            <article key={art.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
              <Link to={`/berita/${art.slug}`} className="relative aspect-video bg-slate-100 block overflow-hidden">
                <img
                  src={art.image_url || '/uploads/defaults/news-blt.svg'}
                  alt={art.title}
                  className="w-full h-full object-cover hover:scale-105 transition duration-300"
                />
                <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-md bg-pekon-primary text-white text-xs font-bold">
                  {art.category}
                </span>
              </Link>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formatDateId(art.published_at)}</span>
                    <span className="inline-flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {art.views}</span>
                  </div>
                  <Link to={`/berita/${art.slug}`} className="font-extrabold text-slate-900 hover:text-pekon-primary line-clamp-2 block">
                    {art.title}
                  </Link>
                  <p className="text-xs text-slate-600 line-clamp-3">{art.excerpt}</p>
                </div>
                <Link to={`/berita/${art.slug}`} className="text-xs font-bold text-pekon-primary inline-flex items-center gap-1 hover:underline">
                  Baca Selengkapnya <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex justify-center gap-2 pt-2">
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`w-9 h-9 rounded-lg text-sm font-bold ${
                page === p ? 'bg-pekon-primary text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
