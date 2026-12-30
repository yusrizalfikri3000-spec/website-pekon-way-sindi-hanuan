import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, Download, Search, BookOpen } from 'lucide-react';
import { apiRequest } from '../../lib/api';

export default function RegulasiPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'produk_hukum';
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');

  useEffect(() => {
    const params = new URLSearchParams({ category: activeTab, q });
    apiRequest(`/api/public/regulations?${params.toString()}`)
      .then((res) => setItems(res.items || []))
      .catch(() => {});
  }, [activeTab, q]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-slate-900 to-sky-900 rounded-3xl p-8 text-white">
        <span className="text-xs font-bold uppercase tracking-wider text-sky-300">Dokumentasi Hukum & PPID</span>
        <h1 className="text-3xl font-extrabold mt-1">Regulasi & Informasi Publik</h1>
        <p className="text-sm text-slate-200 mt-1">Peraturan Pekon, Keputusan Peratin, dan Daftar Informasi Publik</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'produk_hukum' })}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
              activeTab === 'produk_hukum' ? 'bg-pekon-primary text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <BookOpen className="w-4 h-4" /> Produk Hukum
          </button>
          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'informasi_publik' })}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
              activeTab === 'informasi_publik' ? 'bg-pekon-primary text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <FileText className="w-4 h-4" /> Informasi Publik (PPID)
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nomor atau judul..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          />
        </div>
      </div>

      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Belum ada dokumen pada kategori ini.
          </div>
        ) : (
          items.map((doc) => (
            <div key={doc.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded bg-teal-50 text-teal-700 font-bold">{doc.doc_type}</span>
                  <span className="font-mono text-slate-500">No. {doc.doc_number}</span>
                  <span className="text-slate-400">• Tahun {doc.year}</span>
                </div>
                <h3 className="font-extrabold text-slate-900 text-base">{doc.title}</h3>
                {doc.description && <p className="text-sm text-slate-600">{doc.description}</p>}
              </div>
              {doc.file_url ? (
                <a
                  href={doc.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-pekon-primary text-white text-xs font-bold shrink-0 transition"
                >
                  <Download className="w-4 h-4" /> Unduh Dokumen
                </a>
              ) : (
                <span className="text-xs text-slate-400 italic shrink-0">Tersedia di Sekretariat</span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
