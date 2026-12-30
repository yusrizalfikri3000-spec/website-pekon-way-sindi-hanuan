import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Eye, User } from 'lucide-react';
import { apiRequest, formatDateId } from '../../lib/api';

export default function BeritaDetailPage() {
  const { slug } = useParams();
  const [article, setArticle] = useState(null);
  const [related, setRelated] = useState([]);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setNotFound(false);
    apiRequest(`/api/public/articles/${slug}`)
      .then((res) => {
        setArticle(res.article);
        setRelated(res.related || []);
      })
      .catch(() => setNotFound(true));
  }, [slug]);

  if (notFound) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Berita Tidak Ditemukan</h1>
        <Link to="/berita" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-pekon-primary text-white text-sm font-bold">
          <ArrowLeft className="w-4 h-4" /> Kembali ke Berita
        </Link>
      </div>
    );
  }

  if (!article) {
    return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500">Memuat artikel...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 grid lg:grid-cols-12 gap-8">
      <article className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <img
          src={article.image_url || '/uploads/defaults/news-blt.svg'}
          alt={article.title}
          className="w-full aspect-video object-cover"
        />
        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="px-2.5 py-1 rounded-md bg-teal-50 text-teal-700 font-bold">{article.category}</span>
            <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formatDateId(article.published_at)}</span>
            <span className="inline-flex items-center gap-1"><User className="w-3.5 h-3.5" /> {article.author_name}</span>
            <span className="inline-flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {article.views} kali dibaca</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">{article.title}</h1>

          <div className="text-slate-700 leading-relaxed whitespace-pre-line text-sm sm:text-base pt-2 border-t border-slate-100">
            {article.content}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <Link to="/berita" className="inline-flex items-center gap-2 text-sm font-bold text-pekon-primary hover:underline">
              <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Berita
            </Link>
          </div>
        </div>
      </article>

      <aside className="lg:col-span-4 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="font-extrabold text-slate-900">Berita Lainnya</h3>
          <div className="space-y-3">
            {related.map((r) => (
              <Link key={r.id} to={`/berita/${r.slug}`} className="flex gap-3 group">
                <img src={r.image_url || '/uploads/defaults/news-blt.svg'} alt={r.title} className="w-20 h-14 rounded-lg object-cover shrink-0" />
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-slate-800 group-hover:text-pekon-primary line-clamp-2">{r.title}</h4>
                  <span className="text-[11px] text-slate-400">{formatDateId(r.published_at)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
